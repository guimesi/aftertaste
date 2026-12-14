"""Build the MovieLens component with Python 3.10+ and no external libraries.
Run from the repository root: python model.py /path/to/ml-latest-small
Use the 2018 MovieLens latest-small CSVs under GroupLens terms (see dist/NOTICE.txt).
"""
from collections import defaultdict,Counter
import csv,json,sys
from itertools import combinations
from math import sqrt
from pathlib import Path
from statistics import mean

def vector(rows):
    # Binary user by item incidence for ratings >=4. An absent rating is unknown.
    likes=Counter()
    both=Counter()
    for row in rows:
        ids=sorted(i for i,(r,t) in row.items() if r>=4)
        likes.update(ids)
        both.update(combinations(ids,2))
    result={}
    for (a,b),v in sorted(both.items()):
        if v<3:continue
        similarity=v/sqrt(likes[a]*likes[b])*v/(v+8)
        result[f'{a}-{b}']=[round(similarity,6),v]
    return result,likes

def benchmark(rows,ids):
    # Split on people. No feedback from an evaluation user enters vector().
    model,pop=vector(row for user,row in rows.items() if user%5!=0)
    trial=[]
    for user,row in sorted(rows.items()):
        if user%5:continue
        positive=[(t,i) for i,(r,t) in row.items() if r>=4]
        if len(positive)<3:continue
        positive.sort()
        _,target=positive[-1]
        prior=[i for _,i in positive[:-1]]
        pool=sorted(ids-set(prior))
        def score(movie):
            return sum(model.get(f'{min(i,movie)}-{max(i,movie)}',[0])[0] for i in prior)/len(prior)
        hit=lambda f:int(target in sorted(pool,key=f,reverse=True)[:5])
        trial.append((hit(lambda m:pop[m]),hit(lambda m:(score(m),pop[m])),len(pool)))
    return dict(n=len(trial),pop=sum(t[0] for t in trial),cf=sum(t[1] for t in trial),pool=round(mean(t[2] for t in trial),1),candidates=len(ids))

def build(ratings,links):
    movies=json.loads(Path('dist/catalog.mjs').read_text(encoding='utf8').split(' = ',1)[1].strip().rstrip(';'))
    idx={m['imdb']:m['id'] for m in movies}
    local={int(r['movieId']):idx['tt'+r['imdbId'].zfill(7)] for r in links if 'tt'+r['imdbId'].zfill(7) in idx}
    rows=defaultdict(dict);all_users=set();count=0
    for r in ratings:
        count+=1
        u=int(r['userId']);all_users.add(u)
        if int(r['movieId']) in local:
            rows[u][local[int(r['movieId'])]]=(float(r['rating']),int(r['timestamp']))
    assert (count,len(all_users))==(100836,610)
    ids={i for row in rows.values() for i in row}
    score=benchmark(rows,ids)
    matrix,pop=vector(rows.values())
    facts=dict(ratings=sum(len(r) for r in rows.values()),users=len(rows),covered=len(ids),size=len(movies),benchmark=score)
    display={'facts':facts,'coLikes':matrix}
    Path('dist/neighbors.mjs').write_text('export const {facts,coLikes} = '+json.dumps(display,separators=(',',':'))+';\n',encoding='utf8')
    print(facts,len(matrix),'pairs')
if __name__=='__main__':
    folder=Path(sys.argv[1])
    with (folder/'ratings.csv').open(encoding='utf8') as ratings,(folder/'links.csv').open(encoding='utf8') as links:
        build(csv.DictReader(ratings),csv.DictReader(links))
