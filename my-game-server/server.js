import { WebSocketServer } from 'ws';
import http from 'http';
import { v4 as uuidv4 } from 'uuid';

// 1. Create the HTTP server for health checks
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Health check OK');
});

// 2. Create the WebSocket server and attach it to the HTTP server
const wss = new WebSocketServer({ server });

const players = {};
const port = process.env.PORT || 10000;

wss.on('connection', (ws) => {
    const clientId = uuidv4();
    console.log(`✅ Client ${clientId} connected.`);

    // Send the new client their unique ID
    ws.send(JSON.stringify({ type: 'id', id: clientId }));

    // Send the new client the current state of all other players
    ws.send(JSON.stringify({ type: 'init', players: players }));

    ws.on('message', (message) => {
        try {
            const data = JSON.parse(message);

            // When we get an update, store the player's full state
            if (data.type === 'update' && data.data) {
                players[clientId] = data.data; // Includes x, y, z, rotY, color, model, AND name

                // Broadcast this update to all other clients
                wss.clients.forEach(client => {
                    if (client !== ws && client.readyState === ws.OPEN) {
                        client.send(JSON.stringify({
                            type: 'update',
                            id: clientId,
                            data: players[clientId]
                        }));
                    }
                });
            }
        } catch (error) {
            console.error(`Error processing message from ${clientId}:`, error);
        }
    });

    ws.on('close', () => {
        console.log(`❌ Client ${clientId} disconnected.`);
        // Remove the player from our state
        delete players[clientId];
        // Broadcast the disconnect event to all remaining clients
        wss.clients.forEach(client => {
            if (client.readyState === ws.OPEN) {
                client.send(JSON.stringify({ type: 'disconnect', id: clientId }));
            }
        });
    });

    ws.onerror = (error) => {
        console.error(`WebSocket error from ${clientId}:`, error);
    }
});

// 3. Start listening
server.listen(port, () => {
    console.log(`✅ Server is running on port ${port}`);
});
