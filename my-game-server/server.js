// server.js
const WebSocket = require('ws');
const port = process.env.PORT || 8080;
const wss = new WebSocket.Server({ port });

const players = {}; 

console.log(`✅ Server is running on port ${port}`);

wss.on('connection', ws => {
    const id = Math.random().toString(36).substr(2, 9);
    console.log(`  -> Player connected: ${id}`);

    players[id] = {
        x: 0, y: 0, z: 5, rotY: 0, 
        color: '#ff0000', model: 'lambo'
    };

    ws.send(JSON.stringify({ type: 'init', players: players }));

    ws.on('message', message => {
        try {
            const msg = JSON.parse(message);
            if (msg.type === 'update' && msg.data) {
                players[id] = msg.data;
                const updateMessage = JSON.stringify({ type: 'update', id: id, data: msg.data });
                wss.clients.forEach(client => {
                    if (client !== ws && client.readyState === WebSocket.OPEN) {
                        client.send(updateMessage);
                    }
                });
            }
        } catch (e) {
            console.error('Failed to parse message.');
        }
    });

    ws.on('close', () => {
        console.log(`  <- Player disconnected: ${id}`);
        delete players[id];
        wss.clients.forEach(client => {
            if (client.readyState === WebSocket.OPEN) {
                client.send(JSON.stringify({ type: 'disconnect', id: id }));
            }
        });
    });
});
