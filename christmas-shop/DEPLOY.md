# Christmas Shop — 確認用公開手順

対象は確認用 Firebase **manabi-game-landcheck** のみ。本番プロジェクトには適用しない。

1. PR #109 の Rules テストと Chromium / WebKit のブラウザテストを確認する。
2. Firebase Console で manabi-game-landcheck の現在の Firestore Rules を開き、別ファイルにバックアップする。匿名認証が有効であることを確認する。
3. 現在の Rules の `match /databases/{database}/documents { ... }` 内へ、次のブロックだけを追加する。既存の Rules は置き換えない。既に同名の match が存在する場合は、重複追加せず差分を確認する。
4. 確認用プロジェクトの Rules を公開する。PR をレビュー・マージし、GitHub Pages の独立ページ `christmas-shop/index.html` が配信されたことを確認する。
5. 異なる2台で番号による接続、送受信、役割交代、完成を確認する。通信を切ったときには1台用モードへ戻れることも確認する。

## 追加する Rules

```javascript
    // Christmas Shop: preview-only, short-lived anonymous rooms. Never deploy to production.
    match /christmasShopRooms/{code} {
      function anonymous() {
        return request.auth != null && request.auth.token.firebase.sign_in_provider == 'anonymous';
      }
      function alive(d) {
        return d.created is timestamp && request.time < d.created + duration.value(2, 'h');
      }
      function member(d) {
        return request.auth.uid == d.host || request.auth.uid == d.guest;
      }
      function validRoom(d) {
        return d.keys().hasAll(['host','guest','round','messages','created'])
          && d.keys().hasOnly(['host','guest','round','messages','created'])
          && d.host is string && d.guest is string && d.host != d.guest
          && d.round is int && d.round in [0,1,2]
          && d.messages is list && d.messages.size() <= 40 && d.created is timestamp;
      }
      function join(old, next) {
        return old.guest == '' && old.round == 0 && old.messages.size() == 0
          && request.auth.uid != old.host && next.guest == request.auth.uid
          && next.diff(old).affectedKeys().hasOnly(['guest']);
      }
      function validGift(m, round) {
        return m is map && m.keys().hasAll(['item','qty','round'])
          && m.keys().hasOnly(['item','qty','round'])
          && m.item in ['star','bell','ribbon','present','snowman','candy','ball','stocking']
          && m.qty is int && m.qty >= 1 && m.qty <= 5 && m.round == round;
      }
      function sender(d) {
        return (d.round == 0 && request.auth.uid == d.host)
          || (d.round == 1 && request.auth.uid == d.guest);
      }
      function customer(d) {
        return (d.round == 0 && request.auth.uid == d.guest)
          || (d.round == 1 && request.auth.uid == d.host);
      }
      function send(old, next) {
        return old.guest != '' && sender(old)
          && next.diff(old).affectedKeys().hasOnly(['messages'])
          && next.messages.size() == old.messages.size() + 1
          && validGift(next.messages[old.messages.size()], old.round)
          && next.messages == old.messages.concat([next.messages[old.messages.size()]]);
      }
      function advance(old, next) {
        return old.guest != '' && customer(old) && old.round < 2
          && old.messages.size() > 0 && old.messages[old.messages.size()-1].round == old.round
          && next.round == old.round + 1 && next.diff(old).affectedKeys().hasOnly(['round']);
      }
      allow get: if anonymous() && code.matches('^[0-9]{6}$')
        && (!exists(/databases/$(database)/documents/christmasShopRooms/$(code))
          || (alive(resource.data) && (member(resource.data) || resource.data.guest == '')));
      allow list: if false;
      allow create: if anonymous() && code.matches('^[0-9]{6}$')
        && validRoom(request.resource.data) && request.resource.data.host == request.auth.uid
        && request.resource.data.guest == '' && request.resource.data.round == 0
        && request.resource.data.messages.size() == 0 && request.resource.data.created == request.time;
      allow update: if anonymous() && alive(resource.data) && validRoom(request.resource.data)
        && (join(resource.data, request.resource.data) || send(resource.data, request.resource.data)
          || advance(resource.data, request.resource.data));
      allow delete: if false;
    }
```

## 注意

- 6桁番号、匿名UID、飾りの種類・個数、時刻のみ通信に使う。氏名、成績、ポイントは扱わない。
- 待機中は番号を知っている匿名利用者が参加可能。参加後はメンバー以外の読み書きが拒否される。
- 2時間でアクセスが失効するが、データは自動削除されない。授業後、管理者が christmasShopRooms の不要な文書だけを削除する。
- 現在の試作は再読み込み時の復帰に未対応。通信なしモードでは1台で両作品を作成し最後に切り替えて鑑賞できる。
