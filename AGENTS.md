# Local simulator

Before finishing each task in this workspace, verify that the Case Opening Simulator is serving http://127.0.0.1:5173/ and leave it running unless the user asks to stop it. Keep this origin stable so browser saves remain accessible.

Reuse a healthy server. If the port is free, start Vite as a hidden background process from `case-opening-simulator` with `node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5173 --strictPort`. Verify the page title and HTTP status after startup. Keep temporary test servers on separate ports. Never stop an unrelated process to free the port.
