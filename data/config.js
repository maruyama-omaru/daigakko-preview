/* 申込みフォームの送信先。
   Google Apps Script（gas/Code.gs）を「ウェブアプリ」として公開したときの URL（…/exec）を formEndpoint に入れる。
   空のあいだは「試作」として、入力のチェックだけをして送信はしない。
   これは秘密の情報ではない（ブラウザから誰でも見える）。パスワードや鍵はここに書かない。 */
window.DAIGAKKO_CONFIG = {
  formEndpoint: ""
};
