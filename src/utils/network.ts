import net from 'node:net';

export function checkPortAvailability(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.unref();
    server.on('error', () => resolve(false));
    server.on('listening', () => {
      server.close();
      resolve(true);
    });
    server.listen(port);
  });
}

export async function tryListeningPort(startPort: number): Promise<number> {
  let port = startPort;

  do {
    const isPortAvailable = await checkPortAvailability(port);
    if (isPortAvailable) {
      return port;
    }
    port += 1;
  } while (port <= 65535);

  throw new Error('No available port found between the start port and 65535');
}
