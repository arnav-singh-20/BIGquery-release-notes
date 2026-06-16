import time
import urllib.request
import xml.etree.ElementTree as ET
from bs4 import BeautifulSoup
import re
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

# Cache configuration
CACHE_EXPIRY_SECONDS = 300  # 5 minutes
cache = {
    'data': None,
    'last_updated': 0
}

def fetch_and_parse_release_notes():
    url = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
    req = urllib.request.Request(
        url, 
        headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}
    )
    with urllib.request.urlopen(req) as response:
        xml_data = response.read()
    
    root = ET.fromstring(xml_data)
    ns = {'atom': 'http://www.w3.org/2005/Atom'}
    
    items = []
    item_counter = 0
    
    for entry in root.findall('atom:entry', ns):
        date_str = entry.find('atom:title', ns).text
        updated_str = entry.find('atom:updated', ns).text
        date_iso = updated_str.split('T')[0] if updated_str else ''
        
        # Get link
        links = entry.findall('atom:link', ns)
        link = ''
        for l in links:
            if l.attrib.get('rel') == 'alternate':
                link = l.attrib.get('href', '')
                break
        if not link and links:
            link = links[0].attrib.get('href', '')
            
        content_elem = entry.find('atom:content', ns)
        if content_elem is None or not content_elem.text:
            continue
            
        content_html = content_elem.text
        
        # Parse content_html using BeautifulSoup to split into items
        soup = BeautifulSoup(content_html, 'html.parser')
        
        h3s = soup.find_all('h3')
        if not h3s:
            # Entire content is one item
            text_content = soup.get_text().strip()
            text_content = re.sub(r'\s+', ' ', text_content)
            item_counter += 1
            items.append({
                'id': f"item_{item_counter}",
                'date': date_str,
                'date_iso': date_iso,
                'updated': updated_str,
                'type': 'General',
                'html': str(soup),
                'text': text_content,
                'link': link
            })
        else:
            for h3 in h3s:
                item_type = h3.get_text().strip()
                # Gather siblings until the next h3
                sibling_html = []
                sibling_text_parts = []
                curr = h3.next_sibling
                while curr and curr.name != 'h3':
                    if curr.name:
                        sibling_html.append(str(curr))
                        sibling_text_parts.append(curr.get_text())
                    elif isinstance(curr, str) and curr.strip():
                        sibling_html.append(curr)
                        sibling_text_parts.append(curr)
                    curr = curr.next_sibling
                
                html_str = "".join(sibling_html).strip()
                text_str = " ".join(sibling_text_parts).strip()
                text_str = re.sub(r'\s+', ' ', text_str)
                
                item_counter += 1
                items.append({
                    'id': f"item_{item_counter}",
                    'date': date_str,
                    'date_iso': date_iso,
                    'updated': updated_str,
                    'type': item_type,
                    'html': html_str,
                    'text': text_str,
                    'link': link
                })
                
    return items

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/notes')
def get_notes():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    current_time = time.time()
    
    if force_refresh or not cache['data'] or (current_time - cache['last_updated'] > CACHE_EXPIRY_SECONDS):
        try:
            notes = fetch_and_parse_release_notes()
            cache['data'] = notes
            cache['last_updated'] = current_time
        except Exception as e:
            # If fetch fails but we have cached data, fall back to it
            if cache['data']:
                return jsonify({
                    'success': False,
                    'error': str(e),
                    'message': 'Failed to fetch new data. Returning cached data.',
                    'notes': cache['data'],
                    'last_updated': cache['last_updated']
                })
            else:
                return jsonify({
                    'success': False,
                    'error': str(e)
                }), 500
                
    return jsonify({
        'success': True,
        'notes': cache['data'],
        'last_updated': cache['last_updated']
    })

if __name__ == '__main__':
    app.run(debug=True, port=5001)
