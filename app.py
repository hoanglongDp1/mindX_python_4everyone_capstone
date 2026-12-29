from flask import Flask, jsonify, send_file, request
import pandas as pd
import ngrok

app = Flask(__name__)

COLUMNS = {
    "gender": "gender",
    "race/ethnicity": "ethnicity",
    "parental level of education": "education",
    "lunch": "lunch",
    "test preparation course": "preparation",
    "math score": "math",
    "reading score": "reading",
    "writing score": "writing",
}
df = pd.read_csv('StudentsPerformance.csv').rename(columns=COLUMNS)
# print(df.head)

# Clean columns name to name without space and special characters
FACTORS = ["gender","ethnicity","education","lunch","preparation"]
SUBJECTS = ["math", "reading", "writing"]
OPTIONS = {}
BINS = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 101]
BIN_LABELS = ["0-9", "10-19", "20-29", "30-39", "40-49", "50-59", "60-69", "70-79", "80-89", "90-100"]

for factor in FACTORS:
    OPTIONS[factor] = df[factor].unique().tolist()
# print(OPTIONS)

# df["gender"]                  Lấy một cột
# df[["gender", "math"]]        Lấy nhiều cột
# df[df["gender"] == "female"]  Giữ các dòng True
def filtered_args():
    result = df
    for factor in FACTORS:
        value = request.args.get(factor)
        if value:
            result = result[result[factor] == value]         
    return result

@app.get('/')
def home():
    return send_file('index.html')

@app.get('/api/options')
def options():
    return jsonify(OPTIONS)

@app.get('/api/summary')
def summary():
    result = {"count": len(df)}
    for subject in SUBJECTS:
        # result[subject] = float(df[subject]).mean().round(1)
        result[subject] = float(df[subject].mean().round(1))
    return jsonify(result)

@app.get('/api/average-score')
def cal_avg_score():
    group = request.args.get('group', 'lunch')
    data = filtered_args()
    table = data.groupby(group)[SUBJECTS].mean()
    table['count'] = data.groupby(group).size()
    table = table.rename_axis("name").reset_index()
    return jsonify(table.to_dict(orient='records'))

# column            Các điểm cần xếp
# bins=BINS         Các mốc cắt: 0, 10, 20, ..., 90, 101
# labels=BIN_LABELS	Tên đặt cho từng khoảng: "0-9", "10-19"...
# right=False	    Mốc bên phải không tính vào khoảng
def count_ranges(column):
    return pd.cut(column, bins=BINS, labels=BIN_LABELS, right=False).value_counts(sort=False)

@app.get('/api/distribution')
def cal_distribution():
    data = filtered_args()
    table = data[SUBJECTS].apply(count_ranges).rename_axis("name").reset_index()
    return jsonify(table.to_dict(orient='records'))

if __name__ == '__main__':
    app.run(debug=True, port=5000)
