// A single acknowledgement, no computation, storage or further requests.
self.postMessage('prisma-worker');
self.close();
