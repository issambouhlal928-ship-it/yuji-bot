const { Client, GatewayIntentBits, EmbedBuilder } = require('discord.js');
const { Player } = require('discord-player');
const { DefaultExtractors } = require('@discord-player/extractor');
const express = require('express');

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent, GatewayIntentBits.GuildVoiceStates]
});

const player = new Player(client);
if (player.extractors.loadDefault) player.extractors.loadDefault();
else if (player.extractors.loadMulti) player.extractors.loadMulti(DefaultExtractors);

const PREFIX = 'f!';
const app = express();
app.get('/', (req, res) => res.send('Yuji is online!'));
app.listen(process.env.PORT || 3000);

client.once('ready', () => console.log(`Logged in as ${client.user.tag}`));

client.on('messageCreate', async (message) => {
  console.log('MSG:', message.content); if (message.author.bot || !message.content.startsWith(PREFIX)) return;
  const args = message.content.slice(PREFIX.length).trim().split(/ +/);
  const command = args.shift().toLowerCase();

  if (command === 'join') {
    const channel = message.member.voice.channel;
    if (!channel) return message.reply('دخل لشي روم صوتي بعدا!');
    const queue = player.nodes.create(message.guild, { metadata: message.channel });
    try { queue.connect(channel); message.reply('دخلت للروم 🔊'); }
    catch { message.reply('ماقدرتش ندخل!'); }
  }

  if (command === 'play') {
    const query = args.join(' ');
    if (!query) return message.reply('كتب: `f!play اسم الأغنية`');
    const channel = message.member.voice.channel;
    if (!channel) return message.reply('دخل لشي روم صوتي بعدا!');
    try {
      const { track } = await player.play(channel, query, { nodeOptions: { metadata: message } });
      message.reply(`كيشغل دابا: **${track.title}** 🎶`);
    } catch (e) { console.log(e); message.reply('ماقدرتش نشغل هاد الأغنية، جرب وحدة أخرى. YouTube كيبلوكي شي مرات.'); }
  }

  if (command === 'skip') {
    const queue = player.nodes.get(message.guild);
    if (!queue) return message.reply('ماكاين والو كيتشغل!');
    queue.node.skip(); message.reply('دزت للأغنية الجاية ⏭️');
  }

  if (command === 'stop' || command === 'leave') {
    const queue = player.nodes.get(message.guild);
    if (!queue) return message.reply('أنا أصلا ماداخلش!');
    queue.delete(); message.reply('حيدت و خرجت 👋');
  }

  if (command === 'queue') {
    const queue = player.nodes.get(message.guild);
    if (!queue || !queue.tracks.size) return message.reply('اللائحة خاوية!');
    const list = queue.tracks.map((t, i) => `${i+1}. ${t.title}`).slice(0, 10).join('\n');
    message.reply(`**Queue:**\n${list}`);
  }
});

client.login(process.env.TOKEN);
