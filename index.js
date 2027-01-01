const { Client, GatewayIntentBits } = require('discord.js');
const { Player, QueryType } = require('discord-player');
const { DefaultExtractors } = require('@discord-player/extractor');
const express = require('express');

const app = express();
app.get('/', (req, res) => res.send('Yuji is alive!'));
app.listen(3000);

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates,
  ],
});

const player = new Player(client);

(async () => {
  try {
    if (typeof player.extractors.loadMulti === 'function') {
      await player.extractors.loadMulti(DefaultExtractors);
    } else {
      for (const ext of DefaultExtractors) {
        await player.extractors.load(ext);
      }
    }
    console.log('Extractors loaded');
  } catch (e) {
    console.log('Extractor load error:', e);
  }
})();

client.once('ready', () => {
  console.log(`Logged in ${client.user.tag}`);
});

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;
  if (!message.content.startsWith('f!')) return;

  const args = message.content.slice(2).trim().split(/ +/);
  const command = args.shift().toLowerCase();

  if (command === 'play') {
    const query = args.join(' ');
    if (!query) return message.reply('كتب سميت الأغنية من بعد f!play');
    const channel = message.member?.voice.channel;
    if (!channel) return message.reply('دخل لشي Voice Channel عاد طلب الأغنية.');

    try {
      console.log('SEARCHING:', query);
      const searchResult = await player.search(query, {
        requestedBy: message.author,
        searchEngine: QueryType.SOUNDCLOUD_SEARCH,
      });

      console.log('FOUND:', searchResult.tracks.length, searchResult.tracks[0]?.title);

      if (!searchResult.hasTracks()) {
        return message.reply('مالقيتش هاد الأغنية ف SoundCloud، جرب وحدة أخرى.');
      }

      const queue = player.nodes.create(message.guild.id, {
        metadata: message.channel,
        leaveOnEnd: true,
        leaveOnStop: true,
        leaveOnEmpty: true,
      });

      if (!queue.connection) await queue.connect(channel);

      queue.addTrack(searchResult.tracks[0]);

      if (!queue.isPlaying()) await queue.node.play();

      message.reply(`🎵 خدامة: **${searchResult.tracks[0].title}**`);
    } catch (e) {
      console.log('PLAY ERROR:', e);
      message.reply('ماقدرتش نشغل هاد الأغنية، جرب وحدة أخرى.');
    }
  }

  if (command === 'skip') {
    const queue = player.nodes.get(message.guild.id);
    if (!queue) return message.reply('ماكاين والو خدام.');
    queue.node.skip();
    message.reply('⏭️ دزت للأغنية اللي من بعد.');
  }

  if (command === 'stop') {
    const queue = player.nodes.get(message.guild.id);
    if (!queue) return message.reply('ماكاين والو خدام.');
    queue.delete();
    message.reply('⏹️ حبست.');
  }
});

player.events.on('playerStart', (queue, track) => {
  console.log('STARTED PLAYING:', track.title);
});

player.events.on('error', (queue, e) => {
  console.log('PLAYER ERROR:', e);
});

client.login(process.env.TOKEN);
