const express = require('express');
const app = express();
const port = 5000;

app.get('/', (req, res) => {
    const uptime = process.uptime();
    const hours = Math.floor(uptime / 3600);
    const minutes = Math.floor((uptime % 3600) / 60);
    res.send(`
        <html>
            <head><title>AFK Pool Bot</title></head>
            <body style="font-family: Arial; padding: 20px; background: #1a1a1a; color: #fff;">
                <h1>🤖 Minecraft AFK Pool Bot</h1>
                <p>Status: <span style="color: #00ff00;">RUNNING</span></p>
                <p>Uptime: ${hours}h ${minutes}m</p>
                <p>Server: ${process.env.MINECRAFT_SERVER || 'Check config.json'}</p>
            </body>
        </html>
    `);
});

module.exports = { keep_alive: app.listen(port, '0.0.0.0', () => console.log(`Keep-alive server running on port ${port}`)) };
