from flask import Flask, jsonify, send_file

import pandas as pd

app = Flask(__name__)

df = pd.read_csv('StudentsPerformance.csv')
data = df.to_dict(orient='records')
FACTORS = df.columns.to_list()

# print(FACTORS)

@app.route('/')
def home():
    return send_file('index.html')

@app.route('/gender-by-ethnicity')
def cal_gender_by_ethnicity():
    table = pd.crosstab(df['race/ethnicity'], df['gender'])
    return jsonify([{'name': name, 'male': int(row['male']), 'female': int(row['female'])}
        for name, row in table.iterrows()
    ])

if __name__ == '__main__':
    app.run(debug=True, port=5000)
