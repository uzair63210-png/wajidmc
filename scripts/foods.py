"""Build the local per-100-g USDA reference. Run with the SR Legacy CSV zip."""
import csv
import io
import json
import sys
from zipfile import ZipFile

archive = ZipFile(sys.argv[1])

def rows(name):
    path = next(p for p in archive.namelist() if p.endswith('/' + name + '.csv'))
    with archive.open(path) as stream:
        yield from csv.DictReader(io.TextIOWrapper(stream, encoding='utf-8-sig'))

# Keep absent nutrients as null rather than reporting an invented zero.
codes = [1008,1003,1005,1004,1079,2000,1258,1093,1092,1087,1089,1253,1162]
foods = {r['fdc_id']: dict(id=r['fdc_id'], name=r['description'], values=[None]*len(codes), portions=[]) for r in rows('food')}
for row in rows('food_nutrient'):
    code = int(row['nutrient_id'])
    if code in codes and row['amount']:
        foods[row['fdc_id']]['values'][codes.index(code)] = float(row['amount'])
for row in rows('food_portion'):
    if row['modifier'] and float(row['gram_weight']) > 0:
        foods[row['fdc_id']]['portions'].append([row['amount']+' '+row['modifier'],float(row['gram_weight'])])
result = sorted((r for r in foods.values() if None not in r['values'][:4]),key=lambda r:r['name'])
print(len(result), 'foods', [sum(r['values'][i]!=None for r in result) for i in range(len(codes))])
with open('public/nutrition/foods.json','w') as f:
    json.dump(result,f,separators=(',',':'))
