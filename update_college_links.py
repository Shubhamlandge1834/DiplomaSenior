import json
import time
import os
import re
import random
import requests
from bs4 import BeautifulSoup
from urllib.parse import urlparse, parse_qs, unquote

# Rotating User Agents to prevent rate limiting
USER_AGENTS = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:109.0) Gecko/20100101 Firefox/121.0",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2.1 Safari/605.1.15",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36 Edg/121.0.0.0",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36"
]

# Exclude directories and portals
EXCLUDE_DOMAINS = [
    "shiksha.com", "collegedekho.com", "collegebatch.com", "justdial.com", 
    "careers360.com", "collegedunia.com", "getmyuni.com", "wikipedia.org", 
    "facebook.com", "linkedin.com", "twitter.com", "instagram.com", 
    "youtube.com", "mapsofindia.com", "targetstudy.com", "indcareer.com", 
    "university-directory.org", "embibe.com", "studyneta.com", "collegesearch.in",
    "shiksha", "collegedekho", "collegedunia", "careers360", "wikipedia"
]

def extract_college_code(college_name):
    match = re.match(r"^(\d+)", str(college_name))
    return str(match.group(1)) if match else ""

def clean_college_name(college_name):
    cleaned = re.sub(r"^\d+\s+", '', str(college_name))
    cleaned = re.sub(r"\(.*?\)", "", cleaned)
    cleaned = cleaned.split(",")[0].strip()
    return cleaned

def get_base_domain(url):
    try:
        parsed = urlparse(url)
        netloc = parsed.netloc.lower()
        if netloc.startswith("www."):
            netloc = netloc[4:]
        return netloc
    except Exception:
        return ""

def search_college_links(college_name):
    query = f"{college_name} official website placements fees"
    print(f"  Searching DDG: '{query}'")
    
    search_url = f"https://duckduckgo.com/html/?q={requests.utils.quote(query)}"
    
    res = None
    retries = 3
    for attempt in range(retries):
        headers = {
            "User-Agent": random.choice(USER_AGENTS),
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.5",
            "Referer": "https://duckduckgo.com/",
            "Connection": "keep-alive"
        }
        try:
            res = requests.get(search_url, headers=headers, timeout=15)
            if res.status_code == 200:
                break
            elif res.status_code in [202, 403, 429]:
                # Dynamic Cool-down if rate limited
                cool_down = 60 + random.randint(10, 30)
                print(f"  Rate limited (HTTP {res.status_code}). Cooling down for {cool_down} seconds (attempt {attempt+1}/{retries})...")
                time.sleep(cool_down)
            else:
                print(f"  HTTP {res.status_code}. Sleeping 10s before retry (attempt {attempt+1}/{retries})...")
                time.sleep(10)
        except Exception as e:
            print(f"  Attempt {attempt+1} error: {e}. Sleeping 10s...")
            time.sleep(10)
            res = None
            
    if not res or res.status_code != 200:
        print(f"  Failed to get search page after {retries} attempts.")
        return "", "", ""
        
    official_url = ""
    placement_url = ""
    fee_url = ""
    
    try:
        soup = BeautifulSoup(res.content, "html.parser")
        results = []
        for a in soup.find_all("a", class_="result__url"):
            href = a.get("href", "")
            if href:
                if "uddg=" in href:
                    parsed_href = urlparse(href)
                    query_params = parse_qs(parsed_href.query)
                    actual_url = query_params.get("uddg", [""])[0]
                    if actual_url:
                        results.append(unquote(actual_url))
                elif href.startswith("http"):
                    results.append(href)
    except Exception as e:
        print(f"  Parsing error: {e}")
        return "", "", ""
        
    # 1. Identify official website from the results
    for href in results:
        domain = get_base_domain(href)
        if not domain:
            continue
        
        is_excluded = False
        for ex in EXCLUDE_DOMAINS:
            if ex in domain:
                is_excluded = True
                break
                
        if not is_excluded:
            parsed = urlparse(href)
            official_url = f"{parsed.scheme}://{parsed.netloc}/"
            break
            
    if not official_url:
        for href in results:
            if href:
                official_url = href
                break
                
    if not official_url:
        return "", "", ""
        
    official_domain = get_base_domain(official_url)
    
    # 2. Look for placement and fee links on the official domain in the search results
    for href in results:
        domain = get_base_domain(href)
        if domain == official_domain:
            href_lower = href.lower()
            if not placement_url and any(x in href_lower for x in ["placement", "recruit", "career", "job"]):
                placement_url = href
            if not fee_url and any(x in href_lower for x in ["fee", "structure", "admission", "cost", "charge"]):
                fee_url = href
                
    # 3. Fallbacks if placement/fee links not found on official domain
    if official_domain:
        if not placement_url:
            placement_url = f"{official_url.rstrip('/')}/placement"
        if not fee_url:
            fee_url = f"{official_url.rstrip('/')}/fee-structure"
            
    return official_url, placement_url, fee_url

def main():
    json_path = "src/data/final_json.json"
    details_path = "src/data/college_details.json"
    
    if not os.path.exists(json_path) or not os.path.exists(details_path):
        print("Required files do not exist.")
        return
        
    with open(json_path, 'r', encoding='utf-8') as f:
        final_data = json.load(f)
        
    with open(details_path, 'r', encoding='utf-8') as f:
        details_data = json.load(f)
        
    # Get college code to clean name mapping
    unique_colleges = {}
    for row in final_data:
        raw_name = row.get("college_name", "")
        code = str(extract_college_code(raw_name))
        name = clean_college_name(raw_name)
        if code and code not in unique_colleges:
             unique_colleges[code] = name
             
    print(f"Loaded {len(unique_colleges)} colleges from final_json.json")
    print(f"Loaded {len(details_data)} college profiles from college_details.json")
    
    count = 0
    updated_count = 0
    
    for code, details in details_data.items():
        count += 1
        name = unique_colleges.get(code, f"College {code}")
        
        # Check if websites links are already present
        websites = details.get("websites", [])
        
        # We need to fill links if they are empty
        needs_official = True
        needs_placement = True
        needs_fee = True
        
        official_idx = -1
        placement_idx = -1
        fee_idx = -1
        
        for idx, item in enumerate(websites):
            lbl = item.get("label", "").lower()
            url = item.get("url", "")
            
            if "official" in lbl or "visit" in lbl:
                official_idx = idx
                if url: needs_official = False
            elif "placement" in lbl:
                placement_idx = idx
                if url: needs_placement = False
            elif "fee" in lbl:
                fee_idx = idx
                if url: needs_fee = False
                
        if not (needs_official or needs_placement or needs_fee):
            continue
            
        print(f"\n[{count}/{len(details_data)}] Checking {code} - {name}")
        
        # Search links
        official_url, placement_url, fee_url = search_college_links(name)
        
        if not official_url:
            print(f"  Could not find official website for {name}")
            # Add a small delay to prevent spam
            time.sleep(5)
            continue
            
        print(f"  Found Official: {official_url}")
        print(f"  Found Placement: {placement_url}")
        print(f"  Found Fee: {fee_url}")
        
        # Create websites array if it doesn't exist
        if not websites:
            websites = [
                {"label": "Visit Official Website", "url": ""},
                {"label": "View Placement Records", "url": ""},
                {"label": "View Fee Structure", "url": ""}
            ]
            official_idx = 0
            placement_idx = 1
            fee_idx = 2
            
        # Update values
        if needs_official and official_url and official_idx != -1:
            websites[official_idx]["url"] = official_url
        if needs_placement and placement_url and placement_idx != -1:
            websites[placement_idx]["url"] = placement_url
        if needs_fee and fee_url and fee_idx != -1:
            websites[fee_idx]["url"] = fee_url
            
        details["websites"] = websites
        updated_count += 1
        
        # Save after every update to be safe
        with open(details_path, 'w', encoding='utf-8') as f:
            json.dump(details_data, f, indent=2)
        print(f"  Saved progress to college_details.json")
            
        # Default delay between searches (reduced for faster scraping on main domain)
        delay = random.uniform(2.5, 5.0)
        print(f"  Sleeping for {delay:.1f}s...")
        time.sleep(delay)
        
    print(f"\nDone! Updated {updated_count} college profiles.")

if __name__ == "__main__":
    main()
