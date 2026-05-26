import json

def extract_college_names(obj, result):
    if isinstance(obj, dict):
        if "College Name" in obj:
            result.add(obj["College Name"].strip())
        for value in obj.values():
            extract_college_names(value, result)

    elif isinstance(obj, list):
        for item in obj:
            extract_college_names(item, result)


# Load JSON
with open("cap1.json", "r", encoding="utf-8") as file:
    data = json.load(file)

unique_colleges = set()
extract_college_names(data, unique_colleges)

# Print result
print(f"Total Unique Colleges: {len(unique_colleges)}\n")
for college in sorted(unique_colleges):
    print(college)
