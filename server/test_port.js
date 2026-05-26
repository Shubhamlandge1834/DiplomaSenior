import net from 'net';

const server = net.createServer();
server.on('error', (err) => {
    console.error('Server error:', err);
});
server.listen(4001, () => {
    console.log('Successfully bound to port 4001');
    server.close(() => {
        console.log('Server closed');
    });
});
