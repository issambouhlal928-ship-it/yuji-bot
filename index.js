const { Client, GatewayIntentBits } = require('discord.js');
const { joinVoiceChannel, createAudioPlayer, createAudioResource, AudioPlayerStatus } = require('@discordjs/voice');
const play = require('play-dl');
const express = require('express');

const app = express();
app.get('/', (req, res) => res.send('Yuji is online!'));
app.listen(process.env.PORT || 3000, () => console.log('Web server running'));

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent, GatewayIntentBits.GuildVoiceStates, GatewayIntentBits.GuildMembers]
});

let queue = [];
let player = createAudioPlayer();
let connection = null;
let playing = false;
let lastChannel = null;

async function playNext() {
  if (queue.length === 0) { playing = false; return; }
  playing = true;
  const item = queue[0];
  try {
    const stream = await play.stream(item.url);
    const resource = createAudioResource(stream.stream, { inputType: stream.type });
    player.play(resource);
    lastChannel.send(`▶️ دابا خدام: **${item.title}**`);
  } catch (e) {
    console.log(e);
    lastChannel.send('❌ ماقدرتش نشغل هاد الغنية');
    queue.shift();
    playNext();
  }
}

player.on(AudioPlayerStatus.Idle, () => {
  queue.shift();
  if (queue.length > 0) playNext();
  else playing = false;
});

client.on('ready', () => console.log(`Logged in as ${client.user.tag}`));

client.on('messageCreate', async (msg) => {
  if (msg.author.bot) return;
  if (!msg.content.startsWith('!')) return;
  const args = msg.content.slice(1).trim().split(/ +/);
  const cmd = args.shift().toLowerCase();
  const voiceChannel = msg.member?.voice?.channel;

  if (cmd === 'play' || cmd === 'p') {
    if (!voiceChannel) return msg.reply('❌ دخل لشي Voice Channel بعدا!');
    if (!args.length) return msg.reply('كتب: `!play سميت الغنية`');
    const query = args.join(' ');
    msg.channel.send(`🔍 كنقلب على: **${query}**...`);
    try {
      let url = query;
      let title = query;
      if (!query.startsWith('http')) {
        const searched = await play.search(query, { limit: 1 });
        if (!searched.length) return msg.reply('مالقيتش هاد الغنية');
        url = searched[0].url;
        title = searched[0].title;
      } else {
        const info = await play.video_info(url);
        title = info.video_details.title;
      }
      queue.push({ url, title });
      lastChannel = msg.channel;
      if (!connection) {
        connection = joinVoiceChannel({ channelId: voiceChannel.id, guildId: msg.guild.id, adapterCreator: msg.guild.voiceAdapterCreator });
        connection.subscribe(player);
      }
      if (!playing) playNext();
      else msg.channel.send(`✅ تزادت ف اللائحة: **${title}**`);
    } catch (e) { console.log(e); msg.reply('❌ وقع مشكل، عاود جرب'); }
  }

  if (cmd === 'skip') {
    if (queue.length === 0) return msg.reply('ماكاين والو باش ندوز');
    player.stop();
    msg.channel.send('⏭️ دزت للغنية اللي من بعدها');
  }

  if (cmd === 'stop' || cmd === 'leave') {
    queue = [];
    player.stop();
    if (connection) { connection.destroy(); connection = null; }
    playing = false;
    msg.channel.send('⏹️ حبست و خرجت');
  }

  if (cmd === 'queue' || cmd === 'q') {
    if (queue.length === 0) return msg.reply('اللائحة خاوية');
    let text = queue.map((s, i) => `${i+1}. ${s.title}`).join('\n');
    msg.reply('🎵 **اللائحة:**\n' + text);
  }

  if (cmd === 'help') {
    msg.reply('**أوامر Yuji:**\n`!play سميت الغنية` - تشغيل\n`!skip` - دوز\n`!queue` - شوف اللائحة\n`!stop` - حبس و خرج');
  }
});

client.login(process.env.TOKEN);
