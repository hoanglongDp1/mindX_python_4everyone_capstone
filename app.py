from flask import Flask, jsonify, send_file, request

import pandas as pd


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
    table = data.groupby(group)[SUBJECTS].mean().rename_axis("name").reset_index()
    return jsonify(table.to_dict(orient='records'))

@app.get('/api/gender-by-ethnicity')
def cal_gender_by_ethnicity():
    table = pd.crosstab(df['ethnicity'], df['gender'])
    return jsonify([{'name': name, 'male': int(row['male']), 'female': int(row['female'])}
        for name, row in table.iterrows()
    ])

if __name__ == '__main__':
    app.run(debug=True, port=5000)
