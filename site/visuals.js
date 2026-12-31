// One moving picture for every lesson page, in the same order as course.js.
// Pieces are separated by ";". Positions run from 0 to 100 across and down.
//   ~ x y w h Label     a cloud        ! x y w h Label   a storm cloud
//   a:icon x y Label    an icon        a:icon* ...       the same icon, broken
//   a>b  traffic   a=b  both ways   a|b  blocked   a-b  a plain line   (add :words to label it)
const VISUALS = {
  basics: [[
    '~ 56 8 44 84 Data centre;u:laptop 8 50 You;a:plug 36 50 API;s:server 69 34;t:server 87 34;v:server 69 66;w:server 87 66;u>a;a>s;a>v',
    '~ 0 12 42 74 Zone A;~ 58 12 42 74 Zone B;a:server 21 52;b:server 79 52;a=b:copies',
    '~ 0 14 30 72 IaaS;~ 35 14 30 72 PaaS;~ 70 14 30 72 SaaS;a:server 15 50 You patch;b:doc 50 50 Your code;c:phone 85 50 Just use it'], [
    'u:laptop 8 45 You;~ 26 10 74 72;a:server 46 42 App 99.9%;b:db 82 42 Data 99.9%;u>a;a>b:= 99.8%',
    '! 50 0 50 46 Zone A;~ 50 54 50 46 Zone B;u:laptop 10 50 You;a:server* 76 31;b:server 76 85;u|a;u>b',
    '~ 32 0 68 100;u:laptop 8 48 You;a:server 50 26 Any one;b:server 50 72 Is fine;d:db 84 48 Sessions;u>a;u>b;a>d;b>d'], [
    'a:disk 10 46 Last backup;b:bolt 50 46 Crash;c:server 90 46 Back up;a-b:RPO;b>c:RTO',
    '~ 0 10 100 78;a:disk 13 46 Backup;b:db 38 46 Pilot light;c:server 63 46 Warm;d:globe 88 46 Active;a>b;b>c;c>d',
    'a:doc 8 48 Code;b:check 38 48 Plan;~ 58 10 42 78 Apply;c:server 70 48;d:db 89 48;a>b;b>c']],
  compute: [[
    's:server 10 48 One machine;~ 34 0 66 30;~ 34 34 66 30;~ 34 68 66 30;a:chip 50 16;b:chip 50 50;c:chip 50 84;d:box 82 16;e:box 82 50;f:box 82 84;s>a;s>b;s>c;a-d:own OS;b-e:own OS;c-f:own OS',
    '~ 0 0 100 96;a:box 20 30 App;b:box 50 30 App;c:box 80 30 App;k:chip 50 76 One shared kernel;k>a;k>b;k>c',
    'e:bolt 10 46 Event;~ 28 10 44 74;f:fn 50 44 Runs;z:moon 90 46 Then nothing;e>f;f-z'], [
    'u:laptop 7 48 You;l:balance 34 48 Balancer;~ 56 0 44 62;! 56 66 44 34;a:server 78 14;b:server 78 44;c:server* 78 82;u>l;l>a;l>b;l|c',
    'g:graph 10 46 Traffic up;c:clock 46 46 1 to 2 minutes;~ 66 8 34 78;s:server 83 44 New server;g>c;c>s',
    '~ 0 8 68 80 Once;~ 73 8 27 80 Each call;a:box 12 50 Get code;b:gear 34 50 Start;c:plug 56 50 Connect;d:fn 86 50 Handler;a>b;b>c;c>d'], [
    'u:laptop 7 46 You;a:server 30 46 Fast reply;q:queue 58 46 Queue;~ 74 0 26 100;w:gear 87 26 Worker;v:gear 87 72 Worker;u=a;a>q;q>w;q>v',
    'q:queue 10 48 Queue;! 32 0 36 44;~ 32 52 36 48;a:gear* 50 22;b:gear 50 74 Try again;d:doc 88 74 ID seen?;q>a;q>b;b>d',
    'a:laptop 8 18;b:laptop 8 50;c:laptop 8 82;k:clock 40 50 Wait 1, 2, 4 s;! 66 14 34 70;s:server 83 46 Struggling;a-k;b-k;c-k;k>s']],
  storage: [[
    '~ 0 8 100 80 One zone;s:server 22 48 Server;d:disk 78 48 Disk;s=d:blocks',
    'u:laptop 8 48 You;b:bucket 36 48 Bucket;~ 58 0 42 30;~ 58 34 42 30;~ 58 68 42 30;x:doc 79 16;y:doc 79 50;z:doc 79 84;u>b;b>x;b>y;b>z',
    'u:laptop 8 46 Delete all;! 28 8 34 78;b:bucket* 45 46 All copies gone;~ 70 8 30 78;c:disk 85 46 Backup;u>b;b-c'], [
    's:search 9 46 Find Ana;~ 26 6 74 80;t:tree 46 44 Index;d:db 84 44 The row;s>t;t>d:few steps',
    '~ 0 8 100 80 All or nothing;a:coin 22 48 Account A;b:coin 78 48 Account B;a>b:$50',
    'k:key 7 48 Key;h:gear 32 48 Hash;~ 58 0 42 30;! 58 34 42 30;~ 58 68 42 30;a:db 79 16;b:db 79 50;c:db 79 84;k>h;h-a;h>b:hot;h-c'], [
    'u:laptop 8 48 You;~ 46 0 54 46;~ 46 54 54 46;m:db 72 20 Main;r:db 72 76 Copy, a bit late;u>m:write;r>u:read;m>r',
    '~ 0 10 38 78 Side A;~ 62 10 38 78 Side B;a:db 19 50;b:db 81 50;a|b',
    'a:laptop 8 24;b:laptop 8 74;~ 30 4 70 90;c:bolt 48 48 Cache;d:db 86 48 Database;a>c;b>c;c>d:misses']],
  networking: [[
    'u:laptop 7 48 You;r:globe 38 48 Resolver;~ 62 0 38 30;~ 62 34 38 30;~ 62 68 38 30;a:server 74 16;b:server 74 50;c:server 74 84;u=r;r=a:root;r=b:.ca;r=c:sfu.ca',
    'u:laptop 10 46 Browser;k:lock 50 46 TLS keys;~ 70 8 30 78;s:server 85 46 Server;u=k:SYN, ACK;k=s',
    'u:laptop 10 46 Browser;~ 60 8 40 78;s:server 80 46 Server;u=s:GET, then 200'], [
    'i:globe 7 48 Internet;~ 34 0 66 46;~ 34 54 66 46;g:gate 50 20 Gateway;a:server 82 20 Public;d:db 82 74 Private;i>g;g>a;i|d',
    '~ 0 8 62 80;s:server 14 46 Private;n:gate 46 46 NAT;i:globe 90 46 Internet;s>n;n>i:out only',
    'u:laptop 7 46 You;a:gate 32 46 ACL: subnet;~ 48 6 52 82;g:shield 62 44 Group;s:server 88 44 Server;u>a;a>g;g>s'], [
    'u:laptop 8 50 You;~ 58 0 42 46;! 58 54 42 46;a:server 80 20 Refused;b:shield 80 74 Timeout;u=a;u|b',
    '~ 0 10 100 78;a:globe 12 46 1. DNS;b:plug 38 46 2. Port;c:lock 63 46 3. TLS;d:doc 88 46 4. HTTP;a>b;b>c;c>d',
    'u:laptop 7 48 You;l:balance 36 48 Layer 7;~ 58 0 42 46;~ 58 54 42 46;a:server 82 20;b:bucket 82 76;u>l;l>a:/api;l>b:/images']],
  permissions: [[
    'u:laptop 9 46 Who?;~ 26 6 74 82;p:shield 46 44 Policy;b:bucket 84 44 On what?;u>p;p>b:may I?',
    '! 0 10 44 78 User key;~ 56 10 44 78 Role;k:key 22 50 Works forever;r:badge 78 50 Expires in hours',
    '~ 0 4 47 92 Yours;~ 53 4 47 92 AWS;a:doc 13 50 Data;b:key 34 50 Access;c:building 66 50 Buildings;d:server 87 50 Hardware'], [
    'a:shield 10 46 Any deny?;~ 30 8 40 78;b:check 50 46 Any allow?;c:lock 90 46 If not, no;a>b;b-c',
    '~ 0 8 40 80 Account A;~ 60 8 40 80 Account B;a:badge 20 50 Allows asking;b:bucket 80 50 Allows entry;a>b',
    '~ 0 8 100 80;k:key 14 46 KMS key;d:key 50 46 Data key;f:lock 86 46 Your file;k>d:wraps;d>f:locks'], [
    'x:bolt 7 46 Attacker;! 22 6 78 80;s:server 34 46 Web bug;k:key 62 46 Credentials;b:bucket 88 46 Data;x>s;s>k;k>b',
    'u:laptop 7 46 Small rights;f:fn 36 46 New function;! 54 6 46 80;r:badge 66 46 Admin role;d:db 89 46 Everything;u>f;f>r;r>d',
    '~ 0 10 100 78;a:lock 12 46 1. Disable;b:disk 38 46 2. Keep proof;c:search 63 46 3. Read logs;d:gear 88 46 4. Fix;a>b;b>c;c>d']],
  cost: [[
    '~ 0 2 58 94;a:clock 14 46 Time;b:disk 44 26 Space;c:globe 44 72 Movement;d:coin 86 48 The bill;a>d;b>d;c>d',
    '~ 0 8 42 80;s:server 21 46 Your app;i:globe 86 46 Internet;s>i:out costs $',
    '! 0 8 42 80 Stopped;s:moon 21 50 No compute;~ 50 8 28 80;d:disk 64 48 Disk stays;c:coin 91 48 Still bills;d>c'], [
    '~ 0 8 100 80;a:graph 15 46 Metric;b:tree 50 46 Trace;c:doc 85 46 Log;a>b:where?;b>c:why?',
    '~ 0 8 44 80 Average;! 56 8 44 80 p99;a:clock 22 50 200 ms;b:clock 78 50 10 seconds',
    'a:graph 12 24 Errors up;b:chip 12 74 CPU busy;~ 58 10 42 76;c:bell 79 46 Wake someone;a>c;b|c'], [
    '~ 0 10 100 78;a:doc 12 46 Push;b:gear 38 46 Build once;c:check 63 46 Test;d:server 88 46 Ship;a>b;b>c;c>d',
    'l:balance 14 48 Traffic;~ 54 0 46 46;~ 54 54 46 46;a:server 78 20 Old version;b:server 78 76 Canary;l>a:99%;l-b:1%',
    '~ 0 10 100 78;a:db 12 46 1. Add new;b:doc 38 46 2. Write both;c:check 63 46 3. Switch;d:db 88 46 4. Drop old;a>b;b>c;c>d']]
};
if (typeof module !== 'undefined') module.exports = VISUALS;
