# Accessing from Home Network

## Quick Steps

1. **Find your Mac's IP address:**
   ```bash
   ipconfig getifaddr en0
   ```
   Or check: System Preferences > Network > Wi-Fi/Ethernet > IP Address

2. **Access from other devices:**
   - Open browser on any device on your home network
   - Go to: `http://YOUR_IP_ADDRESS:3000`
   - Example: `http://192.168.1.100:3000`

## Detailed Instructions

### Step 1: Find Your IP Address

**Method 1 - Terminal:**
```bash
ipconfig getifaddr en0    # For Wi-Fi
ipconfig getifaddr en1    # For Ethernet (if different)
```

**Method 2 - System Settings:**
1. Open System Settings (or System Preferences on older macOS)
2. Go to Network
3. Select your active connection (Wi-Fi or Ethernet)
4. Your IP address is shown (e.g., 192.168.1.100)

### Step 2: Verify Docker is Accessible

Docker is already configured to accept connections from your network:
- Port mapping: `0.0.0.0:3000->3000/tcp` ✅
- This means it's accessible from all network interfaces

### Step 3: Configure Firewall (if needed)

**macOS Firewall:**
1. System Settings > Network > Firewall
2. If firewall is ON, you may need to allow port 3000
3. Or temporarily disable firewall to test

**Allow port 3000:**
```bash
# Check if firewall is blocking
sudo /usr/libexec/ApplicationFirewall/socketfilterfw --getglobalstate

# If needed, allow Docker (usually not needed as Docker handles this)
```

### Step 4: Access from Other Devices

**From any device on your home network:**
- Phone, tablet, laptop, etc.
- Make sure they're on the same Wi-Fi network
- Open browser and go to: `http://YOUR_IP:3000`

**Example:**
- If your Mac's IP is `192.168.1.100`
- Access from phone: `http://192.168.1.100:3000`

## Troubleshooting

### Can't access from other devices?

1. **Check IP address is correct:**
   ```bash
   ipconfig getifaddr en0
   ```

2. **Verify Docker is running:**
   ```bash
   docker-compose ps
   ```
   Should show: `0.0.0.0:3000->3000/tcp`

3. **Test from Mac first:**
   ```bash
   curl http://localhost:3000
   ```
   Should return HTML (or check in browser)

4. **Check firewall:**
   - macOS Firewall might be blocking
   - Try disabling temporarily to test

5. **Verify same network:**
   - All devices must be on the same Wi-Fi network
   - Check router settings if needed

6. **Try IP instead of localhost:**
   - On your Mac, try: `http://YOUR_IP:3000` instead of `localhost:3000`
   - This verifies network binding works

### Port Already in Use?

If port 3000 is already used:
1. Change port in `docker-compose.yml`:
   ```yaml
   ports:
     - "3001:3000"  # Use 3001 instead
   ```
2. Restart: `docker-compose restart`

## Security Notes

⚠️ **Important for Home Network:**
- This is accessible to anyone on your Wi-Fi network
- Change the default admin password!
- Consider using a strong password
- For production, use HTTPS and proper authentication

## Dynamic IP Address

Your IP might change if:
- Router is restarted
- DHCP lease expires
- You reconnect to Wi-Fi

**Solution:** Set a static IP in your router settings, or check IP each time.

