const mineflayer = require('mineflayer');
const fs = require('fs');
const { keep_alive } = require("./keep_alive");

let rawdata = fs.readFileSync('config.json');
let data = JSON.parse(rawdata);

let bot;
let afkInterval;
let angle = 0;
let reconnectTimeout;

const HOME_POINT = {
    x: -210,
    y: 145,
    z: -25
};

function createBot() {
    console.log(`🤖 Starting bot...`);
    console.log(`📡 Server: ${data["ip"]}:${data["port"]}`);
    console.log(`👤 Username: ${data["name"]}`);
    console.log(`⏳ Attempting to connect...`);

    bot = mineflayer.createBot({
        host: data["ip"],
        port: parseInt(data["port"]) || 25565,
        username: data["name"],
        version: false,
        checkTimeoutInterval: 60000
    });

    setupBotEvents();
}

function setupBotEvents() {

    bot.on('login', () => {
        console.log('✅ Logged In - AFK Pool Bot Active');
    });

    bot.once('spawn', () => {
        const pos = bot.entity.position;
        console.log(`✅ Bot spawned at: X:${Math.floor(pos.x)} Y:${Math.floor(pos.y)} Z:${Math.floor(pos.z)}`);
        console.log(`🏠 Home point set to: X:${HOME_POINT.x} Y:${HOME_POINT.y} Z:${HOME_POINT.z}`);
        console.log('⏳ Navigating to home point in 3 seconds...');
        
        setTimeout(() => {
            navigateToHome();
        }, 3000);
    });

    function navigateToHome() {
        const pos = bot.entity.position;
        const distance = Math.sqrt(
            Math.pow(pos.x - HOME_POINT.x, 2) + 
            Math.pow(pos.z - HOME_POINT.z, 2)
        );
        
        if (distance < 3) {
            console.log('✅ Already at home point!');
            startAFKPool();
        } else {
            console.log(`📍 Distance to home: ${Math.floor(distance)} blocks. Moving there...`);
            moveToHome();
        }
    }
    
    function moveToHome() {
        const checkInterval = setInterval(() => {
            const pos = bot.entity.position;
            const dx = HOME_POINT.x - pos.x;
            const dz = HOME_POINT.z - pos.z;
            const distance = Math.sqrt(dx * dx + dz * dz);
            
            if (distance < 3) {
                bot.clearControlStates();
                clearInterval(checkInterval);
                console.log('✅ Arrived at home point!');
                startAFKPool();
            } else {
                const yaw = Math.atan2(-dx, -dz);
                bot.look(yaw, 0, true);
                bot.setControlState('forward', true);
                bot.setControlState('jump', true);
            }
        }, 100);
        
        setTimeout(() => {
            clearInterval(checkInterval);
            bot.clearControlStates();
            console.log('⏱️ Navigation timeout - starting AFK at current position');
            startAFKPool();
        }, 60000);
    }

    function startAFKPool() {
        console.log('🏊 AFK Pool mode activated - swimming in circles at home point');
        
        if (afkInterval) clearInterval(afkInterval);
        
        afkInterval = setInterval(() => {
            angle += 0.1;
            
            const yaw = angle;
            bot.look(yaw, 0, true);
            
            bot.setControlState('forward', true);
            bot.setControlState('jump', true);
            
            setTimeout(() => {
                bot.clearControlStates();
            }, 800);
            
        }, 1000);
    }

    bot.on('kicked', (reason) => {
        console.log('❌ Bot was kicked:', reason);
        clearInterval(afkInterval);
        reconnect(5000);
    });

    bot.on('error', (err) => {
        console.log('⚠️ Bot error:', err.message);
        if (err.message.includes('ECONNREFUSED') || err.message.includes('ETIMEDOUT') || err.message.includes('ECONNRESET')) {
            console.log('🔄 Server might be offline. Retrying in 30 seconds...');
            console.log('💡 Make sure your Aternos server is online!');
        }
    });

    bot.on('end', () => {
        console.log('🔌 Bot disconnected');
        clearInterval(afkInterval);
        reconnect(10000);
    });

    bot.on('health', () => {
        if (bot.health && bot.health < 5) {
            console.warn('⚠️ Low health detected:', bot.health);
        }
    });
}

function reconnect(delay) {
    if (reconnectTimeout) clearTimeout(reconnectTimeout);
    
    console.log(`🔄 Reconnecting in ${delay/1000} seconds...`);
    reconnectTimeout = setTimeout(() => {
        createBot();
    }, delay);
}

process.on('uncaughtException', (err) => {
    console.log('⚠️ Caught exception:', err.message);
});

createBot();
