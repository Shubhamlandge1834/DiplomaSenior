import json
import os

def main():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    src_data_dir = os.path.join(os.path.dirname(base_dir), 'src', 'data')
    
    final_json_path = os.path.join(src_data_dir, 'final_json.json')
    seat_matrix_path = os.path.join(src_data_dir, 'seat_matrix.json')
    college_details_path = os.path.join(src_data_dir, 'college_details.json')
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

    try:
        with open(college_details_path, 'r', encoding='utf-8') as f:
            college_details = json.load(f)
        print(f"Loaded {len(college_details)} college details records.")
    except Exception as e:
        print(f"Error loading college_details.json: {e}")
        college_details = {}

    fees_json_path = os.path.join(src_data_dir, 'fees.json')
    fees_map = {}
    try:
        with open(fees_json_path, 'r', encoding='utf-8') as f:
            fees_list = json.load(f)
            for item in fees_list:
                raw_code = str(item.get("college_code", "")).strip()
                code = raw_code.zfill(4) if len(raw_code) < 4 else raw_code
                fees_map[code] = {
                    "tuition_fee": item.get("tuition_fee", 0),
                    "development_fee": item.get("development_fee", 0),
                    "total_fee": item.get("total_fee", 0),
                    "district": item.get("district", "")
                }
        print(f"Loaded {len(fees_list)} fee records from fees.json.")
    except Exception as e:
        print(f"Error loading fees.json: {e}")

    def format_fee_table_block(fee_rec):
        tuition = fee_rec.get("tuition_fee", 0)
        dev = fee_rec.get("development_fee", 0)
        total = fee_rec.get("total_fee", 0)
        district = fee_rec.get("district", "")

        obc_tuition = round(tuition / 2)
        obc_dev = dev
        obc_total = obc_tuition + obc_dev

        sbc_dev = dev
        sbc_total = dev

        block = f"Official Fee Breakdown (District: {district}):\n"
        block += f"- Open Category: Tuition Fee = ₹{tuition:,}, Development Fee = ₹{dev:,}, Total Fee = ₹{total:,}\n"
        block += f"- OBC / EBC / SEBC / EWS Category: Tuition Fee = ₹{obc_tuition:,}, Development Fee = ₹{obc_dev:,}, Total Fee = ₹{obc_total:,}\n"
        block += f"- SBC, VJ, DT, NT, TFWS & Girls Category: Tuition Fee = ₹0 (—), Development Fee = ₹{sbc_dev:,}, Total Fee = ₹{sbc_total:,}\n"
        block += f"- SC / ST Category: Tuition Fee = ₹0 (—), Development Fee = ₹0 (—), Total Fee = ₹0 (—)\n\n"
        block += "Exact Markdown Fee Structure Table:\n"
        block += "| Particulars of Fees(Rs.) | Open | OBC / EBC / SEBC / EWS | SBC, VJ, DT, NT, TFWS & Girls | SC / ST |\n"
        block += "| :--- | :---: | :---: | :---: | :---: |\n"
        block += f"| Tuition Fee | ₹{tuition:,} | ₹{obc_tuition:,} | — | — |\n"
        block += f"| Development Fee | ₹{dev:,} | ₹{obc_dev:,} | ₹{sbc_dev:,} | — |\n"
        block += f"| Total Fee | ₹{total:,} | ₹{obc_total:,} | ₹{sbc_total:,} | — |\n"
        return block

    import re

    def clean_course(name):
        if not name:
            return ""
        name = name.lower()
        name = name.replace("engg", "engineering")
        name = name.replace("tech", "technology")
        name = re.sub(r"\b(science|and|or|of|in|to)\b", "", name)
        name = re.sub(r"[^a-z0-9]", "", name)
        return name

    # Build final_map: (college_code, clean_course_name) -> choice_code
    final_map = {}
    for item in final_json:
        name = item.get("college_name", "")
        cc = item.get("choice_code", "")
        course = item.get("course_name", "")
        if name and cc and course:
            match = re.match(r"^(\d+)", name)
            if match:
                code = match.group(1)
                clean_name = clean_course(course)
                final_map[(code, clean_name)] = cc

    print("Grouping records by choice code...")
    colleges_info = {}

    # Load Seat Matrix
    for item in seat_matrix:
        cc = item.get("choiceCode") or item.get("choice_code", "")
        if not cc:
            continue
        
        inst_code = item.get("instituteCode", "")
        course_name = item.get("courseName") or item.get("course_name", "Unknown")
        
        # Normalize institute code
        norm_inst = inst_code
        if len(inst_code) == 5 and inst_code.startswith("1"):
            norm_inst = inst_code[1:]
            
        clean_sm_course = clean_course(course_name)
        
        # Map to final choice code if possible
        canonical_cc = final_map.get((norm_inst, clean_sm_course))
        if canonical_cc:
            cc = canonical_cc
        else:
            # Fallback normalization: remove leading 1 if choice code starts with 1 and is 10 digits
            if len(cc) == 10 and cc.startswith("1"):
                cc = cc[1:]
            elif len(cc) == 5 and cc.startswith("1"):
                cc = cc[1:]

        # If already added, merge seats info
        if cc in colleges_info:
            colleges_info[cc]["seats"] = item.get("seatMatrix") or item.get("categories") or item.get("seats", {})
            colleges_info[cc]["vacant_seats"] = item.get("vacantSeatsWithinSI") or item.get("vacant_seats", 0)
            colleges_info[cc]["lateral_entry"] = item.get("lateralEntry") or item.get("lateral_entry", 0)
            colleges_info[cc]["orphan_seats"] = item.get("orphan") or item.get("orphan_seats", 0)
            colleges_info[cc]["non_minority_seats"] = item.get("nonMinoritySeats") or item.get("non_minority_seats", 0)
            colleges_info[cc]["minority_seats"] = item.get("minoritySeats") or item.get("minority_seats", 0)
            colleges_info[cc]["pwd_details"] = item.get("pwd", {})
            colleges_info[cc]["def_details"] = item.get("def", {})
            colleges_info[cc]["ews_details"] = item.get("ews", {})
        else:
            colleges_info[cc] = {
                "college_name": item.get("instituteName") or item.get("college_name") or item.get("institute_name", "Unknown"),
                "course_name": course_name,
                "status": item.get("status") or item.get("institute_type", "Unknown"),
                "seats": item.get("seatMatrix") or item.get("categories") or item.get("seats", {}),
                "vacant_seats": item.get("vacantSeatsWithinSI") or item.get("vacant_seats", 0),
                "lateral_entry": item.get("lateralEntry") or item.get("lateral_entry", 0),
                "orphan_seats": item.get("orphan") or item.get("orphan_seats", 0),
                "non_minority_seats": item.get("nonMinoritySeats") or item.get("non_minority_seats", 0),
                "minority_seats": item.get("minoritySeats") or item.get("minority_seats", 0),
                "pwd_details": item.get("pwd", {}),
                "def_details": item.get("def", {}),
                "ews_details": item.get("ews", {}),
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
                "vacant_seats": 0,
                "lateral_entry": 0,
                "orphan_seats": 0,
                "non_minority_seats": 0,
                "minority_seats": 0,
                "pwd_details": {},
                "def_details": {},
                "ews_details": {},
                "cutoffs": []
            }
        colleges_info[cc]["cutoffs"].append(item)

    print(f"Processing {len(colleges_info)} unique college-course combinations...")
    
    os.makedirs(output_dir, exist_ok=True)
    
    text_blocks = []
    
    # 1. Course-specific blocks including cutoff, seat matrix and matching college details
    for cc, info in colleges_info.items():
        block = f"College: {info['college_name']}\nCourse: {info['course_name']}\nChoice Code: {cc}\nStatus: {info['status']}\n"
        
        # Merge college_details if code matches (first 4 digits of choice code)
        college_code = cc[:4] if len(cc) >= 4 else ""
        details = college_details.get(college_code, {})
        if details:
            if details.get("description"):
                block += f"Description: {details['description']}\n"
            if details.get("rating"):
                block += f"Rating: {details['rating']}/5\n"
            
            placement = details.get("placement", {})
            if placement:
                block += f"Placement Highest Package: {placement.get('highest_package', 'N/A')}\n"
                block += f"Placement Average Package: {placement.get('average_package', 'N/A')}\n"
                block += f"Placement Success Rate: {placement.get('success_rate', 'N/A')}\n"
                top_rec = placement.get("top_recruiters", [])
                if top_rec:
                    block += f"Top Recruiters: {', '.join(top_rec)}\n"
            
            fees = details.get("fees", {})
            if fees:
                block += f"Average Fee: {fees.get('average', 'N/A')}\n"
                ranges = fees.get("ranges", [])
                if ranges:
                    ranges_str = ", ".join([f"{r.get('course', 'All')}: {r.get('fee', 'N/A')}" for r in ranges])
                    block += f"Fee Structure Category/Course Ranges: {ranges_str}\n"

        fee_rec = fees_map.get(college_code)
        if fee_rec:
            block += format_fee_table_block(fee_rec)

        if details:
            websites = details.get("websites", [])
            if websites:
                links = []
                for web in websites:
                    links.append(f"{web.get('label', 'Link')}: {web.get('url', '')}")
                block += f"College Websites/Resources: {', '.join(links)}\n"
        
        # Format general seat details
        block += f"Vacant Seats Within SI: {info.get('vacant_seats', 0)}\n"
        block += f"Lateral Entry Seats: {info.get('lateral_entry', 0)}\n"
        block += f"Orphan Seats: {info.get('orphan_seats', 0)}\n"
        block += f"Non-Minority Seats: {info.get('non_minority_seats', 0)}\n"
        block += f"Minority Seats: {info.get('minority_seats', 0)}\n"

        # Format seats category split
        seats = info['seats']
        if seats:
            seat_parts = []
            for cat, details_val in seats.items():
                if isinstance(details_val, dict):
                    seat_parts.append(f"{cat} (G:{details_val.get('G',0)}, L:{details_val.get('L',0)})")
                else:
                    seat_parts.append(f"{cat}: {details_val}")
            block += f"Seat Matrix: {', '.join(seat_parts)}\n"
            
        # PWD detailed formatting
        pwd_det = info.get("pwd_details", {})
        if pwd_det and pwd_det.get("totalSeats"):
            pwd_parts = []
            for pwd_cat, pwd_val in pwd_det.get("categoryData", {}).items():
                if pwd_val:
                    pwd_parts.append(f"{pwd_cat}: {pwd_val}")
            pwd_str = f" (Categories -> {', '.join(pwd_parts)})" if pwd_parts else ""
            block += f"PWD Seats: {pwd_det.get('totalSeats', 0)}{pwd_str}\n"
            
        # DEF detailed formatting
        def_det = info.get("def_details", {})
        if def_det and def_det.get("totalSeats"):
            def_parts = []
            for def_cat, def_val in def_det.get("categoryData", {}).items():
                if def_val:
                    def_parts.append(f"{def_cat}: {def_val}")
            def_str = f" (Categories -> {', '.join(def_parts)})" if def_parts else ""
            block += f"DEF Seats: {def_det.get('totalSeats', 0)}{def_str}\n"
            
        # EWS detailed formatting
        ews_det = info.get("ews_details", {})
        if ews_det and ews_det.get("total"):
            block += f"EWS Total Seats: {ews_det.get('total', 0)} (Calculated: {ews_det.get('calculatedEWS', 0)}, Carry Forward: {ews_det.get('carryForward', 0)})\n"
            
        # Format cutoffs
        cutoffs = info['cutoffs']
        if cutoffs:
            # Group cutoffs by stage and year for cleaner reading
            stage_year_cutoffs = {}
            for c in cutoffs:
                year = c.get('year', '2024-25')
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

    # 2. General college-level blocks
    print("Generating general college info blocks...")
    for code, details in college_details.items():
        name = ""
        # Find college name from colleges_info if possible
        for cc, info in colleges_info.items():
            if cc.startswith(code):
                name = info["college_name"]
                break
        if not name:
            name = f"College Code {code}"
            
        gen_block = f"College: {name}\nCollege Code: {code}\n"
        if details.get("description"):
            gen_block += f"Description: {details['description']}\n"
        if details.get("rating"):
            gen_block += f"Rating: {details['rating']}/5\n"
        
        placement = details.get("placement", {})
        if placement:
            gen_block += f"Placement Highest Package: {placement.get('highest_package', 'N/A')}\n"
            gen_block += f"Placement Average Package: {placement.get('average_package', 'N/A')}\n"
            gen_block += f"Placement Success Rate: {placement.get('success_rate', 'N/A')}\n"
            top_rec = placement.get("top_recruiters", [])
            if top_rec:
                gen_block += f"Top Recruiters: {', '.join(top_rec)}\n"
        
        fees = details.get("fees", {})
        if fees:
            gen_block += f"Average Fee: {fees.get('average', 'N/A')}\n"
            ranges = fees.get("ranges", [])
            if ranges:
                ranges_str = ", ".join([f"{r.get('course', 'All')}: {r.get('fee', 'N/A')}" for r in ranges])
                gen_block += f"Fee Structure Category/Course Ranges: {ranges_str}\n"

        fee_rec = fees_map.get(code)
        if fee_rec:
            gen_block += format_fee_table_block(fee_rec)

        websites = details.get("websites", [])
        if websites:
            links = []
            for web in websites:
                links.append(f"{web.get('label', 'Link')}: {web.get('url', '')}")
            gen_block += f"College Websites/Resources: {', '.join(links)}\n"
            
        # Collect all branches/courses for this college to build a summary
        college_courses = []
        for cc, info in colleges_info.items():
            if cc.startswith(code):
                # Format seats category summary
                seats = info.get('seats', {})
                seat_summary = []
                if seats:
                    for cat, details_val in seats.items():
                        if isinstance(details_val, dict):
                            g_val = details_val.get('G', 0)
                            l_val = details_val.get('L', 0)
                            seat_summary.append(f"{cat}: G{g_val} L{l_val}")
                        else:
                            seat_summary.append(f"{cat}: {details_val}")
                seat_str = ", ".join(seat_summary)
                
                # Format cutoffs summary
                cutoffs = info.get('cutoffs', [])
                cutoff_summary = []
                if cutoffs:
                    for c in cutoffs:
                        if c.get('year') == '2024-25' and c.get('stage') == 'Stage-I':
                            cutoff_summary.append(f"{c.get('category')}: {c.get('percent')}%")
                cutoff_str = ", ".join(cutoff_summary)
                
                course_info = f"- {info['course_name']} (Choice Code: {cc}): Vacant: {info.get('vacant_seats', 0)}, Lateral: {info.get('lateral_entry', 0)}"
                if seat_str:
                    course_info += f", Seat Matrix -> {seat_str}"
                if cutoff_str:
                    course_info += f", Cutoffs -> {cutoff_str}"
                
                college_courses.append(course_info)
                
        if college_courses:
            gen_block += "Departments Offered (including Choice Codes, Seats, Category Seat Matrix, and Cutoffs):\n" + "\n".join(college_courses) + "\n"
            
        text_blocks.append(gen_block)

    print("Writing to text file...")
    with open(output_path, 'w', encoding='utf-8') as f:
        # Separate entries by a clear delimiter so text splitter can chunk it appropriately
        f.write('\n\n---\n\n'.join(text_blocks))

    print(f"Success! Output written to {output_path}")

if __name__ == "__main__":
    main()
