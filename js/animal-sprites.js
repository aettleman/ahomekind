/* Plain animal silhouettes, no faces (shared with the films). Each is drawn facing left in a 100 x 84 box, feet on y = 82. */
var SPR = {};
SPR.chicken = function(x){
  x.beginPath();
  x.moveTo(19, 31);
  x.bezierCurveTo(15, 46, 24, 66, 47, 69); x.bezierCurveTo(66, 71, 81, 63, 87, 50);
  x.bezierCurveTo(92, 40, 95, 24, 93, 11); x.bezierCurveTo(86, 17, 77, 30, 64, 35);
  x.bezierCurveTo(53, 39, 42, 35, 37, 26); x.bezierCurveTo(35, 17, 29, 12, 23, 14);
  x.bezierCurveTo(16, 16, 14, 25, 19, 31); x.fill();
  x.beginPath(); x.moveTo(17, 21); x.lineTo(9, 24.5); x.lineTo(17, 27); x.closePath(); x.fill();
  [[20,12,3.4],[25,10,3.8],[30,12.5,3.2]].forEach(function(c){ x.beginPath(); x.arc(c[0], c[1], c[2], 0, 6.2832); x.fill(); });
  x.lineWidth = 3; x.lineCap = 'round';
  x.beginPath(); x.moveTo(50, 68); x.lineTo(48, 81); x.moveTo(61, 68); x.lineTo(63, 81); x.stroke();
};
SPR.chick = function(x){
  x.beginPath(); x.ellipse(56, 58, 26, 20, 0, 0, 6.2832); x.fill();
  x.beginPath(); x.arc(34, 40, 14, 0, 6.2832); x.fill();
  x.beginPath(); x.moveTo(22, 37); x.lineTo(13, 40.5); x.lineTo(22, 43); x.closePath(); x.fill();
  x.beginPath(); x.moveTo(78, 52); x.lineTo(88, 46); x.lineTo(82, 58); x.closePath(); x.fill();
  x.lineWidth = 3.4; x.lineCap = 'round';
  x.beginPath(); x.moveTo(50, 76); x.lineTo(49, 82); x.moveTo(62, 76); x.lineTo(63, 82); x.stroke();
};
SPR.pig = function(x){
  x.beginPath();
  x.moveTo(24, 34);
  x.bezierCurveTo(30, 24, 52, 22, 70, 24); x.bezierCurveTo(88, 26, 96, 36, 95, 48);
  x.bezierCurveTo(94, 60, 84, 66, 68, 66); x.lineTo(36, 66);
  x.bezierCurveTo(26, 66, 18, 60, 16, 52); x.closePath(); x.fill();
  x.beginPath(); x.ellipse(22, 46, 14, 13, 0, 0, 6.2832); x.fill();
  x.beginPath(); x.roundRect(4, 42, 12, 14, 4); x.fill();
  x.beginPath(); x.moveTo(23, 36); x.lineTo(33, 22); x.lineTo(37, 37); x.closePath(); x.fill();
  [[30, 60], [42, 60], [72, 60], [84, 60]].forEach(function(l){ x.beginPath(); x.roundRect(l[0], l[1], 9, 22, 3); x.fill(); });
  x.lineWidth = 2.6; x.lineCap = 'round'; x.beginPath(); x.moveTo(94, 40); x.bezierCurveTo(102, 36, 100, 28, 95, 31); x.stroke();
};
SPR.sheep = function(x){
  var wool = [[34,36,12],[47,30,13],[61,30,13],[75,33,12],[85,42,11],[83,54,11],[70,58,12],[55,59,12],[41,57,12],[33,48,11],[50,45,16],[66,45,16]];
  wool.forEach(function(c){ x.beginPath(); x.arc(c[0], c[1], c[2], 0, 6.2832); x.fill(); });
  x.beginPath(); x.ellipse(20, 40, 9, 12, -.5, 0, 6.2832); x.fill();
  x.beginPath(); x.ellipse(14, 45, 6, 7, -.3, 0, 6.2832); x.fill();
  x.beginPath(); x.ellipse(27, 32, 8, 3.6, -.4, 0, 6.2832); x.fill();
  x.lineWidth = 5; x.lineCap = 'round';
  x.beginPath(); [40, 49, 70, 79].forEach(function(lx){ x.moveTo(lx, 64); x.lineTo(lx, 81); }); x.stroke();
};
SPR.cow = function(x){
  x.beginPath();
  x.moveTo(26, 26); x.lineTo(84, 24);
  x.bezierCurveTo(94, 24, 97, 32, 96, 42); x.lineTo(95, 56);
  x.bezierCurveTo(94, 61, 90, 63, 84, 63); x.lineTo(32, 63);
  x.bezierCurveTo(26, 63, 24, 58, 24, 52); x.closePath(); x.fill();
  x.beginPath(); x.moveTo(26, 24); x.bezierCurveTo(20, 24, 14, 28, 10, 38); x.lineTo(6, 50);
  x.bezierCurveTo(5, 56, 10, 58, 15, 56); x.lineTo(30, 44); x.closePath(); x.fill();
  x.beginPath(); x.ellipse(24, 23, 7, 3, -.3, 0, 6.2832); x.fill();
  x.lineWidth = 2.6; x.lineCap = 'round'; x.beginPath(); x.moveTo(16, 24); x.quadraticCurveTo(13, 17, 17, 14); x.stroke();
  [[29, 58], [38, 58], [78, 58], [87, 58]].forEach(function(l){ x.beginPath(); x.roundRect(l[0], l[1], 7, 24, 3); x.fill(); });
  x.lineWidth = 2.4; x.beginPath(); x.moveTo(95, 30); x.quadraticCurveTo(101, 44, 99, 58); x.stroke();
  x.beginPath(); x.ellipse(99, 60, 2.6, 4, 0, 0, 6.2832); x.fill();
};
SPR.duck = function(x){
  x.beginPath();
  x.moveTo(30, 50);
  x.bezierCurveTo(34, 42, 52, 40, 70, 42); x.bezierCurveTo(82, 43, 90, 38, 95, 34);
  x.bezierCurveTo(94, 50, 88, 70, 62, 73); x.bezierCurveTo(44, 74, 30, 66, 30, 50); x.fill();
  x.beginPath(); x.moveTo(33, 52); x.bezierCurveTo(30, 42, 28, 34, 28, 28); x.lineTo(40, 28); x.bezierCurveTo(40, 36, 42, 44, 46, 50); x.closePath(); x.fill();
  x.beginPath(); x.arc(33, 24, 11, 0, 6.2832); x.fill();
  x.beginPath(); x.moveTo(24, 21); x.bezierCurveTo(16, 20, 10, 23, 9, 27); x.bezierCurveTo(14, 29, 20, 29, 25, 28); x.closePath(); x.fill();
  x.lineWidth = 3; x.lineCap = 'round';
  x.beginPath(); x.moveTo(56, 72); x.lineTo(55, 81); x.moveTo(66, 72); x.lineTo(67, 81); x.stroke();
};
SPR.turkey = function(x){
  for (var i = 0; i < 9; i++){
    var a = -Math.PI * .95 + i * (Math.PI * .9 / 8);
    x.beginPath(); x.ellipse(72 + Math.cos(a) * 20, 40 + Math.sin(a) * 26, 7.5, 15, a + Math.PI / 2, 0, 6.2832); x.fill();
  }
  x.beginPath(); x.ellipse(70, 42, 18, 26, 0, Math.PI, 0); x.fill();
  x.beginPath(); x.ellipse(56, 56, 24, 17, 0, 0, 6.2832); x.fill();
  x.beginPath(); x.moveTo(40, 54); x.bezierCurveTo(34, 46, 30, 36, 30, 28); x.lineTo(38, 26); x.bezierCurveTo(40, 36, 44, 44, 50, 48); x.closePath(); x.fill();
  x.beginPath(); x.arc(32, 24, 7, 0, 6.2832); x.fill();
  x.beginPath(); x.moveTo(26, 22); x.lineTo(19, 25); x.lineTo(26, 27); x.closePath(); x.fill();
  x.beginPath(); x.ellipse(26, 32, 2.6, 6, .2, 0, 6.2832); x.fill();
  x.lineWidth = 3.2; x.lineCap = 'round';
  x.beginPath(); x.moveTo(52, 70); x.lineTo(50, 81); x.moveTo(62, 70); x.lineTo(64, 81); x.stroke();
};
/* relative size of each animal in the crowd (chicken = 1) */
var SIZE = { chicken:1, chick:.56, pig:1.22, sheep:1.16, cow:1.62, duck:.86, turkey:1.16 };
