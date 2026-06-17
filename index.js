const { Client, GatewayIntentBits, Collection } = require('discord.js');
const db = require('quick.db');
require('dotenv').config();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

const prefix = '!';

// Quando o bot ligar
client.once('ready', () => {
  console.log(`✅ ${client.user.tag} está online!`);
  client.user.setActivity('🎰 Tigrinho Fortune', { type: 'PLAYING' });
});

// Comandos
client.on('messageCreate', async message => {
  if (message.author.bot || !message.content.startsWith(prefix)) return;

  const args = message.content.slice(prefix.length).trim().split(/ +/);
  const command = args.shift().toLowerCase();

  // !saldo
  if (command === 'saldo') {
    const saldo = db.get(`saldo_${message.author.id}`) || 0;
    return message.reply(`💰 **Seu saldo:** ${saldo} Cabaninha Coins`);
  }

  // !daily
  if (command === 'daily') {
    const lastDaily = db.get(`daily_${message.author.id}`) || 0;
    const now = Date.now();

    if (now - lastDaily < 86400000) { // 24 horas
      return message.reply('⏰ Você já pegou seu daily hoje!');
    }

    db.set(`daily_${message.author.id}`, now);
    db.add(`saldo_${message.author.id}`, 150);
    return message.reply('✅ Você recebeu **150** Cabaninha Coins!');
  }

  // !tigrinho (Caça-níquel)
  if (command === 'tigrinho' || command === 'slot') {
    const aposta = parseInt(args[0]);
    if (!aposta || aposta < 10) {
      return message.reply('❌ Aposta mínima é **10** coins! Ex: `!tigrinho 50`');
    }

    const saldo = db.get(`saldo_${message.author.id}`) || 0;
    if (saldo < aposta) {
      return message.reply('❌ Você não tem coins suficientes!');
    }

    db.subtract(`saldo_${message.author.id}`, aposta);

    // Lógica simples do Fortune Tiger
    const resultados = ['🟡', '🍒', '🍋', '⭐', '🐯', '💎'];
    const slot1 = resultados[Math.floor(Math.random() * resultados.length)];
    const slot2 = resultados[Math.floor(Math.random() * resultados.length)];
    const slot3 = resultados[Math.floor(Math.random() * resultados.length)];

    const emojis = `${slot1} | ${slot2} | ${slot3}`;

    if (slot1 === slot2 && slot2 === slot3) {
      const ganho = aposta * 8;
      db.add(`saldo_${message.author.id}`, ganho);
      return message.reply(`🎰 ${emojis}\n\n**JACKPOT!** Você ganhou **${ganho}** coins! 🥳`);
    } else if (slot1 === slot2 || slot2 === slot3) {
      const ganho = aposta * 2;
      db.add(`saldo_${message.author.id}`, ganho);
      return message.reply(`🎰 ${emojis}\n\nVocê ganhou **${ganho}** coins!`);
    } else {
      return message.reply(`🎰 ${emojis}\n\n😢 Você perdeu **${aposta}** coins...`);
    }
  }

  // !leaderboard
  if (command === 'leaderboard' || command === 'top') {
    const users = db.all().filter(data => data.ID.startsWith('saldo_'));
    users.sort((a, b) => b.data - a.data);

    let text = '**🏆 Top 10 Mais Ricos**\n\n';
    users.slice(0, 10).forEach((user, index) => {
      const userId = user.ID.replace('saldo_', '');
      text += `${index + 1}º <@${userId}> — **${user.data}** coins\n`;
    });

    message.reply(text || 'Nenhum jogador ainda.');
  }
});

client.login(process.env.TOKEN);
