const { Client, GatewayIntentBits } = require('discord.js');
const { Player, QueryType } = require('discord-player');
const express = require('express');

const app = express();
app.get('/', (req, res) => res.send('Yuji Bot Online'));
app.listen(3000);

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates
  ]
});

const player = new Player(client);
player.extractors.loadDefault();

client.once('ready', () => {
  console.log('Logged in ' + client.user.tag);
});

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;
  if (!message.content.startsWith('f!')) return;

  const args = message.content.slice(2).trim().split(/ +/);
  const command = args.shift().toLowerCase();
  const query = args.join(' ');
  const voiceChannel = message.member?.voice.channel;

  try {
    if (command === 'join') {
      if (!voiceChannel) return message.reply('دخل للروم بعدا 🔊');
      const queue = player.nodes.create(message.guild, { metadata: message.channel });
      await queue.connect(voiceChannel);
      return message.reply('دخلت للروم 🔊');
    }

    if (command === 'play') {
      if (!voiceChannel) return message.reply('دخل للروم بعدا 🔊');
      if (!query) return message.reply('كتب سميت الأغنية: f!play death bed');
      await player.play(voiceChannel, query, {
        searchEngine: QueryType.SOUNDCLOUD_SEARCH,
        nodeOptions: { metadata: message.channel, volume: 80 }
      });
      return message.reply('خدام دابا 🎶');
    }

    if (command === 'skip') {
      player.nodes.get(message.guild)?.node.skip();
      return message.reply('دزنا للي موراها ⏭️');
    }

    if (command === 'stop') {
      player.nodes.get(message.guild)?.delete();
      return message.reply('ساليت ⏹️');
    }
  } catch (e) {
    console.log(e);
    return message.reply('ماقدرتش نشغل هاد الأغنية، جرب وحدة أخرى.');
  }
});

client.login(process.env.TOKEN);
