#!/usr/bin/env python3

from flask import Flask, render_template, request, jsonify, session
from flask_cors import CORS
import urllib.request
import urllib.error
import json
import datetime
import secrets

app = Flask(__name__)
app.secret_key = secrets.token_hex(16)
CORS(app)

# Betfair API endpoint
API_URL = "https://api.betfair.com/exchange/betting/json-rpc/v1"


def call_betfair_api(jsonrpc_req, app_key, session_token):
    """Make a call to Betfair API-NG"""
    try:
        headers = {
            'X-Application': app_key,
            'X-Authentication': session_token,
            'content-type': 'application/json'
        }
        req = urllib.request.Request(API_URL, jsonrpc_req.encode('utf-8'), headers)
        response = urllib.request.urlopen(req)
        json_response = response.read()
        return json.loads(json_response.decode('utf-8'))
    except urllib.error.URLError as e:
        return {'error': f'Service unavailable: {str(e.reason)}'}
    except urllib.error.HTTPError as e:
        return {'error': f'Invalid operation: {str(e)}'}
    except Exception as e:
        return {'error': f'Unexpected error: {str(e)}'}


@app.route('/')
def index():
    """Render the main page"""
    return render_template('index.html')


@app.route('/api/authenticate', methods=['POST'])
def authenticate():
    """Store authentication credentials in session"""
    data = request.json
    app_key = data.get('appKey')
    session_token = data.get('sessionToken')

    if not app_key or not session_token:
        return jsonify({'success': False, 'error': 'Missing credentials'}), 400

    # Test the credentials by calling getEventTypes
    event_type_req = '{"jsonrpc": "2.0", "method": "SportsAPING/v1.0/listEventTypes", "params": {"filter":{}}, "id": 1}'
    result = call_betfair_api(event_type_req, app_key, session_token)

    if 'error' in result or ('result' not in result and 'error' in result):
        return jsonify({'success': False, 'error': 'Invalid credentials'}), 401

    # Store credentials in session
    session['app_key'] = app_key
    session['session_token'] = session_token

    return jsonify({'success': True, 'message': 'Authentication successful'})


@app.route('/api/event-types', methods=['GET'])
def get_event_types():
    """Get all available event types"""
    if 'app_key' not in session or 'session_token' not in session:
        return jsonify({'error': 'Not authenticated'}), 401

    event_type_req = '{"jsonrpc": "2.0", "method": "SportsAPING/v1.0/listEventTypes", "params": {"filter":{}}, "id": 1}'
    result = call_betfair_api(event_type_req, session['app_key'], session['session_token'])

    if 'error' in result:
        return jsonify(result), 500

    try:
        event_types = result.get('result', [])
        return jsonify({'success': True, 'eventTypes': event_types})
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/markets', methods=['GET'])
def get_markets():
    """Get markets for a specific event type"""
    if 'app_key' not in session or 'session_token' not in session:
        return jsonify({'error': 'Not authenticated'}), 401

    event_type_id = request.args.get('eventTypeId', '7')  # Default to Horse Racing
    market_type = request.args.get('marketType', 'WIN')
    country = request.args.get('country', 'GB')
    max_results = request.args.get('maxResults', '10')

    now = datetime.datetime.now().strftime('%Y-%m-%dT%H:%M:%SZ')

    market_catalogue_req = {
        "jsonrpc": "2.0",
        "method": "SportsAPING/v1.0/listMarketCatalogue",
        "params": {
            "filter": {
                "eventTypeIds": [event_type_id],
                "marketCountries": [country],
                "marketTypeCodes": [market_type],
                "marketStartTime": {"from": now}
            },
            "sort": "FIRST_TO_START",
            "maxResults": max_results,
            "marketProjection": ["RUNNER_METADATA", "EVENT", "MARKET_START_TIME"]
        },
        "id": 1
    }

    result = call_betfair_api(json.dumps(market_catalogue_req), session['app_key'], session['session_token'])

    if 'error' in result:
        return jsonify(result), 500

    try:
        markets = result.get('result', [])
        return jsonify({'success': True, 'markets': markets})
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/market-prices', methods=['GET'])
def get_market_prices():
    """Get current prices for a market"""
    if 'app_key' not in session or 'session_token' not in session:
        return jsonify({'error': 'Not authenticated'}), 401

    market_id = request.args.get('marketId')
    if not market_id:
        return jsonify({'error': 'Market ID required'}), 400

    market_book_req = {
        "jsonrpc": "2.0",
        "method": "SportsAPING/v1.0/listMarketBook",
        "params": {
            "marketIds": [market_id],
            "priceProjection": {"priceData": ["EX_BEST_OFFERS", "EX_ALL_OFFERS"]}
        },
        "id": 1
    }

    result = call_betfair_api(json.dumps(market_book_req), session['app_key'], session['session_token'])

    if 'error' in result:
        return jsonify(result), 500

    try:
        market_book = result.get('result', [])
        return jsonify({'success': True, 'marketBook': market_book})
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/place-bet', methods=['POST'])
def place_bet():
    """Place a bet on a selection"""
    if 'app_key' not in session or 'session_token' not in session:
        return jsonify({'error': 'Not authenticated'}), 401

    data = request.json
    market_id = data.get('marketId')
    selection_id = data.get('selectionId')
    side = data.get('side', 'BACK')  # BACK or LAY
    size = data.get('size', '2.00')
    price = data.get('price', '2.00')

    if not market_id or not selection_id:
        return jsonify({'error': 'Market ID and Selection ID required'}), 400

    place_order_req = {
        "jsonrpc": "2.0",
        "method": "SportsAPING/v1.0/placeOrders",
        "params": {
            "marketId": market_id,
            "instructions": [{
                "selectionId": str(selection_id),
                "handicap": "0",
                "side": side,
                "orderType": "LIMIT",
                "limitOrder": {
                    "size": str(size),
                    "price": str(price),
                    "persistenceType": "LAPSE"
                }
            }],
            "customerRef": f"web_{datetime.datetime.now().strftime('%Y%m%d%H%M%S')}"
        },
        "id": 1
    }

    result = call_betfair_api(json.dumps(place_order_req), session['app_key'], session['session_token'])

    if 'error' in result:
        return jsonify(result), 500

    try:
        place_order_result = result.get('result', {})
        return jsonify({'success': True, 'result': place_order_result})
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/account-funds', methods=['GET'])
def get_account_funds():
    """Get account balance"""
    if 'app_key' not in session or 'session_token' not in session:
        return jsonify({'error': 'Not authenticated'}), 401

    account_funds_req = {
        "jsonrpc": "2.0",
        "method": "AccountAPING/v1.0/getAccountFunds",
        "params": {},
        "id": 1
    }

    result = call_betfair_api(json.dumps(account_funds_req), session['app_key'], session['session_token'])

    if 'error' in result:
        return jsonify(result), 500

    try:
        funds = result.get('result', {})
        return jsonify({'success': True, 'funds': funds})
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/logout', methods=['POST'])
def logout():
    """Clear session"""
    session.clear()
    return jsonify({'success': True, 'message': 'Logged out successfully'})


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
