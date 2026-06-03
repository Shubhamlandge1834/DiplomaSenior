import json
import os

def main():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    src_data_dir = os.path.join(os.path.dirname(base_dir), 'src', 'data')
    
    final_json_path = os.path.join(src_data_dir, 'final_json.json')
    seat_matrix_path = os.path.join(src_data_dir, 'seat_matrix.json')
    output_dir = os.path.join(base_dir, 'knowledgebase')
    output_path = os.path.join(output_dir, 'college_data.txt')

    print("Loading data...")
    try:
        with open(final_json_path, 'r', encoding='utf-8') as f:
            final_json = json.load(f)
        print(f"Loaded {len(final_json)} cutoff records.")
    except Exception as e:
        print(f"Error loading final_json.json: {e}")
        return

    try:
        with open(seat_matrix_path, 'r', encoding='utf-8') as f:
            seat_matrix = json.load(f)
        print(f"Loaded {len(seat_matrix)} seat matrix records.")
    except Exception as e:
        print(f"Error loading seat_matrix.json: {e}")
        return

    print("Grouping records by choice code...")
    colleges_info = {}

    # Load Seat Matrix
    for item in seat_matrix:
        cc = item.get("choiceCode") or item.get("choice_code", "")
        if not cc:
            continue
        colleges_info[cc] = {
            "college_name": item.get("instituteName") or item.get("college_name") or item.get("institute_name", "Unknown"),
            "course_name": item.get("courseName") or item.get("course_name", "Unknown"),
            "status": item.get("status") or item.get("institute_type", "Unknown"),
            "seats": item.get("seatMatrix") or item.get("categories") or item.get("seats", {}),
            "ews_seats": item.get("ews", {}).get("total", 0) if isinstance(item.get("ews"), dict) else 0,
            "pwd_seats": item.get("pwd", {}).get("totalSeats", 0) if isinstance(item.get("pwd"), dict) else 0,
            "def_seats": item.get("def", {}).get("totalSeats", 0) if isinstance(item.get("def"), dict) else 0,
            "cutoffs": []
        }

    # Load Cutoffs
    for item in final_json:
        cc = item.get("choice_code", "")
        if not cc:
            continue
        
        if cc not in colleges_info:
            colleges_info[cc] = {
                "college_name": item.get("college_name", "Unknown"),
                "course_name": item.get("course_name", "Unknown"),
                "status": "Unknown",
                "seats": {},
                "ews_seats": 0,
                "pwd_seats": 0,
                "def_seats": 0,
                "cutoffs": []
            }
        colleges_info[cc]["cutoffs"].append(item)

    print(f"Processing {len(colleges_info)} unique college-course combinations...")
    
    os.makedirs(output_dir, exist_ok=True)
    
    text_blocks = []
    
    for cc, info in colleges_info.items():
        block = f"College: {info['college_name']}\nCourse: {info['course_name']}\nChoice Code: {cc}\nStatus: {info['status']}\n"
        
        # Format seats
        seats = info['seats']
        if seats:
            seat_parts = []
            for cat, details in seats.items():
                if isinstance(details, dict):
                    seat_parts.append(f"{cat} (G:{details.get('G',0)}, L:{details.get('L',0)})")
                else:
                    seat_parts.append(f"{cat}: {details}")
            block += f"Seat Matrix: {', '.join(seat_parts)}\n"
            
        # Format EWS, PWD, DEF seats if present
        if info.get("ews_seats"):
            block += f"EWS Seats: {info['ews_seats']}\n"
        if info.get("pwd_seats"):
            block += f"PWD Seats: {info['pwd_seats']}\n"
        if info.get("def_seats"):
            block += f"DEF Seats: {info['def_seats']}\n"
            
        # Format cutoffs
        cutoffs = info['cutoffs']
        if cutoffs:
            # Group cutoffs by stage and year for cleaner reading
            stage_year_cutoffs = {}
            for c in cutoffs:
                year = c.get('year', '2023-24')
                stage = c.get('stage', 'Stage-I')
                key = f"{year} {stage}"
                
                if key not in stage_year_cutoffs:
                    stage_year_cutoffs[key] = []
                    
                cat = c.get('category', 'Unknown')
                rank = c.get('rank', 'N/A')
                pct = c.get('percent', 'N/A')
                stage_year_cutoffs[key].append(f"{cat}: Rank {rank} ({pct}%)")
                
            for sy_key, details_list in stage_year_cutoffs.items():
                block += f"Cutoffs ({sy_key}): {', '.join(details_list)}\n"
                
        text_blocks.append(block)

    print("Writing to text file...")
    with open(output_path, 'w', encoding='utf-8') as f:
        # Separate entries by a clear delimiter so text splitter can chunk it appropriately
        f.write('\n\n---\n\n'.join(text_blocks))

    print(f"Success! Output written to {output_path}")

if __name__ == "__main__":
    main()
