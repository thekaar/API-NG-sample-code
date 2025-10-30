# Betfair API Web Interface

A modern, user-friendly web interface for interacting with the Betfair Exchange API. This application provides a graphical interface for browsing markets, viewing live odds, and placing bets on the Betfair betting exchange.

## Features

- **Authentication**: Secure login with Betfair API credentials
- **Sports Browser**: Browse all available sports and event types
- **Market Explorer**: Search and filter markets by sport, country, and market type
- **Live Odds Display**: Real-time price updates with auto-refresh
- **Bet Placement**: Interactive interface for placing back and lay bets
- **Account Information**: View your account balance and exposure
- **Responsive Design**: Works on desktop, tablet, and mobile devices

## Prerequisites

- Python 3.6 or higher
- Betfair API Application Key
- Betfair Session Token (SSOID)

### Getting Betfair API Credentials

1. **Register for a Betfair account** at [betfair.com](https://www.betfair.com)
2. **Get an Application Key**:
   - Login to your Betfair account
   - Go to Account > API Access > Application Keys
   - Generate a new application key (choose "Delayed" for development)
3. **Get a Session Token**:
   - Use the Betfair login API endpoint
   - Or use the interactive login at [https://identitysso.betfair.com/api/login](https://identitysso.betfair.com/api/login)

## Installation

### 1. Clone the Repository

```bash
git clone <repository-url>
cd API-NG-sample-code
```

### 2. Install Python Dependencies

```bash
pip install -r requirements.txt
```

Or install manually:

```bash
pip install Flask flask-cors
```

### 3. Run the Application

```bash
python app.py
```

The application will start on `http://localhost:5000`

## Usage Guide

### 1. Authentication

1. Open your browser and navigate to `http://localhost:5000`
2. Enter your Betfair **Application Key**
3. Enter your **Session Token** (SSOID)
4. Click **Connect**

If authentication is successful, you'll see the main application interface.

### 2. View Account Information

- Click the **Load Account Balance** button to view your account funds
- Shows available balance, exposure, and discount rate

### 3. Browse Sports

1. Click **Load Sports** to see all available event types
2. Click on any sport card to select it
3. The Event Type ID will be automatically filled in

### 4. Search Markets

1. Select an Event Type ID (e.g., 7 for Horse Racing)
2. Choose a Market Type:
   - **WIN**: Win markets
   - **PLACE**: Place markets
   - **MATCH_ODDS**: Match odds (for sports like football)
3. Enter a Country code (e.g., GB for Great Britain)
4. Click **Load Markets**

### 5. View Live Odds

1. Click on any market from the list
2. The market will be highlighted and prices will load automatically
3. You'll see:
   - **Back prices** (blue boxes): Bet FOR an outcome
   - **Lay prices** (red boxes): Bet AGAINST an outcome
4. Prices refresh automatically every 5 seconds

### 6. Place a Bet

1. Click on any **Back** or **Lay** price box
2. The bet form will be auto-filled with:
   - Market ID
   - Selection ID and Name
   - Side (Back or Lay)
   - Current price
3. Adjust the **Stake** amount (minimum £0.01)
4. Adjust the **Price** if needed
5. Click **Place Bet**
6. Confirm the bet in the popup dialog
7. View the result message (success or error)

### 7. Logout

- Click the **Logout** button at the bottom to clear your session
- You'll be returned to the login screen

## Application Structure

```
API-NG-sample-code/
├── app.py                          # Flask backend application
├── ApiNgDemoJsonRpc-python3.py    # Original command-line script
├── requirements.txt               # Python dependencies
├── templates/
│   └── index.html                # Main HTML template
├── static/
│   ├── css/
│   │   └── style.css            # Stylesheet
│   └── js/
│       └── app.js               # Frontend JavaScript
└── WEB_INTERFACE_README.md      # This file
```

## API Endpoints

The Flask application provides the following REST API endpoints:

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/` | GET | Main page |
| `/api/authenticate` | POST | Authenticate with Betfair API |
| `/api/event-types` | GET | Get all event types (sports) |
| `/api/markets` | GET | Get markets by filters |
| `/api/market-prices` | GET | Get live prices for a market |
| `/api/place-bet` | POST | Place a bet |
| `/api/account-funds` | GET | Get account balance |
| `/api/logout` | POST | Clear session |

## Technology Stack

- **Backend**: Python 3 + Flask
- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **API**: Betfair Exchange API (JSON-RPC)
- **Session Management**: Flask sessions with secure cookies

## Security Considerations

- Session credentials are stored server-side using Flask sessions
- Use HTTPS in production environments
- Never commit API keys or session tokens to version control
- Session tokens expire after a period of inactivity

## Troubleshooting

### "Not authenticated" error
- Check that your Application Key and Session Token are valid
- Session tokens expire; generate a new one if needed

### "No markets found"
- Try different event types or countries
- Some markets may not be available at certain times

### "Bet failed" errors
- Check your account has sufficient balance
- Ensure the stake amount meets minimum requirements
- Verify the market is still open and not suspended

### Prices not updating
- Check your internet connection
- Verify the market is still active
- The auto-refresh runs every 5 seconds

## Development

### Running in Development Mode

The application runs with debug mode enabled by default:

```bash
python app.py
```

### Running in Production

For production deployment:

1. Set `debug=False` in `app.py`
2. Use a production WSGI server like Gunicorn:

```bash
pip install gunicorn
gunicorn -w 4 -b 0.0.0.0:5000 app:app
```

3. Set up HTTPS with a reverse proxy (nginx/Apache)
4. Use environment variables for sensitive configuration

## Comparison with Original CLI

| Feature | CLI Version | Web Interface |
|---------|-------------|---------------|
| Authentication | Command-line args | Web form |
| Market Selection | Hardcoded (Horse Racing) | Interactive browser |
| Price Display | Text output | Visual cards with colors |
| Bet Placement | Demo bet (fails intentionally) | Interactive form |
| Live Updates | Manual refresh | Auto-refresh every 5s |
| Multiple Markets | Single market | Browse unlimited markets |
| User Experience | Terminal-based | Modern web UI |

## Limitations

- This is a **demonstration application** for educational purposes
- Test with small stakes before using real money
- Market data is delayed unless using a paid data subscription
- Some advanced features (market depth, charts) are not implemented
- No bet history or order management features

## Future Enhancements

Potential improvements for future versions:

- WebSocket support for real-time streaming
- Advanced charting and market analysis
- Bet history and P&L tracking
- Multiple market views (ladder, grid)
- Cash-out functionality
- Market alerts and notifications
- Mobile app version

## Support

For issues related to:
- **This web interface**: Open an issue in the repository
- **Betfair API**: Visit [Betfair Developer Support](https://developer.betfair.com)
- **Account issues**: Contact [Betfair Customer Support](https://www.betfair.com/support)

## License

This project is provided as sample code for educational purposes. Please ensure compliance with Betfair's Terms and Conditions when using their API.

## Disclaimer

**⚠️ WARNING**: Betting involves financial risk. This application is for educational and demonstration purposes only. Always bet responsibly and within your means. The developers are not responsible for any financial losses incurred through the use of this application.

## Additional Resources

- [Betfair Developer Documentation](https://developer.betfair.com)
- [Betfair API Forum](https://forum.developer.betfair.com)
- [Exchange API Documentation](https://docs.developer.betfair.com/display/1smk3cen4v3lu3yomq5qye0ni)
