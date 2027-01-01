cd /home/claude/littlelight
exec > >(tee /tmp/runall.log) 2>&1   # the log is rewritten by every run (a stale copy was once read by mistake)
r(){ n=$1; shift; timeout 1500 "$@" > /tmp/t_$n.log 2>&1; echo "$n: pass=$(grep -c '^PASS' /tmp/t_$n.log) fail=$(grep -c '^FAIL' /tmp/t_$n.log) $(grep -o 'ALL PASSED\|FAILED\|CRASH' /tmp/t_$n.log | head -1)"; }
r m1 node tests/m1.js
r n03 node tests/n03.js
r voyage node tests/voyage.js dist/index.html
r real node tests/voyage-real.js dist/index.html
r touch node tests/touch.js
r audio node tests/audio.js
r camsteer node tests/camsteer.js
r update node tests/update.js /tmp/old153/Little-Light-v0.15.3/dist dist/index.html
r lod node tests/lod.js dist/index.html
r assist node tests/assist.js
r backup node tests/backup.js
r inside node tests/inside.js
r stuck node tests/stuck.js
r cam2 node tests/cam2.js
r fun node tests/fun.js
r audio3 node tests/audio3.js
r v041 node tests/v041.js
r orient node tests/orient.js
r v044 node tests/v044.js
r v045 node tests/v045.js
r v046 node tests/v046.js
r v047 node tests/v047.js
r chapter node tests/chapter.js
r tour node tests/tour.js dist/index.html x0 gq0
r tour3 node tests/tour.js dist/index.html x0 gq3
echo DONE
