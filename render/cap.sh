# cap.sh wide|tall shot n [EACH]
r=3840x2160; [ $1 = tall ] && r=2160x3840; export SHOT=$2 TAG=$1_$2 EACH=$4
v/bin/python - shot=$2 n=$3 res=$r out=gpu/none force=1 ${5:+f=$5} <<'P'
import sys
src=open('film2.py').read().replace('from cams import *','from cams import *\nfrom gpucap import render',1); exec(compile(src,'film2g','exec'))
P
