# Smart Vehicle Tracker

A static, browser-based college project demonstration for bike and car registration, simulated GPS movement, and simulated vehicle-security alerts.

## Run locally
You can open `index.html` directly in a browser, or use VS Code Live Server.

## Publish with GitHub Pages
1. Create a public GitHub repository named `smart-vehicle-tracker`.
2. Upload `index.html`, the `static` folder, and this README to the repository root.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Choose branch `main` and folder `/ (root)`, then save.
6. Wait for GitHub Pages to publish the site.

## Demo features
- Add bikes and cars with sample registration numbers.
- Search and filter the registered vehicle list.
- View sample map locations and simulate movement.
- Generate simulated vibration, tamper, and unexpected-movement events.
- Review alerts, dismiss alerts, or confirm a theft within the demo.
- Mark a demo vehicle as recovered.
- Data is saved in the current browser using `localStorage`.

## Important limitations
This is an educational simulation, not a real vehicle-tracking or anti-theft service. It does not read number plates from government databases, locate real vehicles, or contact police. GPS positions and sensor events are simulated. A real deployment would require a secure backend, owner consent, authorized hardware, authentication, and appropriate privacy and security safeguards.

The map uses Leaflet and OpenStreetMap tiles and therefore requires an internet connection.
