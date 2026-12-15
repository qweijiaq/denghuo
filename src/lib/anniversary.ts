export function dedication(today:Date){
  switch((today.getMonth()+1)*100+today.getDate()){
    case 204:return '二月四日，先生的生日。<br>今晚，想读一段您写的故事。';
    case 723:return '今天是七月二十三日。<br>今晚，这盏灯会一直亮着。';
    case 805:return '八月五日，《永远的记忆》出版的日子。<br>这一次，想读得慢一些。';
    case 1231:return '今年的最后一晚。<br>哪本书，你想带到明年？';
    default:return '';
  }
}
