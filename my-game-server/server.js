const http = require('http'); // Import the 'http' module
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 10000;

// 1. Create a standard HTTP server
const server = http.createServer((req, res) => {
  // This function handles regular HTTP requests
  if (req.url === '/' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('Health check OK');
  } else {
    res.writeHead(404);
    res.end();
  }
});

// 2. Attach the WebSocket server to the HTTP server
const wss = new WebSocketServer({ server });

const players = {};

wss.on('connection', (ws) => {
    const clientId = Math.random().toString(36).substring(2, 15);
    console.log(`Client ${clientId} connected.`);
    
    // Initialize player state
    players[clientId] = {
        x: 0, y: 0, z: 0,
        rotY: 0,
        color: '#ff0000',
        model: 'lambo'
    };

    // Send the current state of all other players to the new player
    ws.send(JSON.stringify({ type: 'init', players: players }));

    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message);
            if (data.type === 'update' && data.data) {
                players[clientId] = { ...players[clientId], ...data.data };
                
                // Broadcast the update to all other clients
                wss.clients.forEach(client => {
                    if (client !== ws && client.readyState === ws.OPEN) {
                        client.send(JSON.stringify({ type: 'update', id: clientId, data: players[clientId] }));
                    }
                });
            }
        } catch (error) {
            console.error(`Failed to parse message from ${clientId}:`, message.toString());
        }
    });

    ws.on('close', () => {
        console.log(`Client ${clientId} disconnected.`);
        delete players[clientId];
        // Broadcast the disconnect to all other clients
        wss.clients.forEach(client => {
            if (client.readyState === ws.OPEN) {
                client.send(JSON.stringify({ type: 'disconnect', id: clientId }));
            }
        });
    });

    ws.on('error', (error) => {
        console.error(`WebSocket error for client ${clientId}:`, error);
    });
});

// 3. Make the HTTP server listen on the port
server.listen(PORT, () => {
    console.log(`✅ Server is running on port ${PORT}`);
});
