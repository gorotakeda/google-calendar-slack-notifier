/**
 * Googleカレンダーの予定を段階的にSlackに通知するスクリプト
 * 15分前、10分前、5分前の3回通知
 *
 * 【セットアップ手順】
 * 1. https://script.google.com で新しいプロジェクトを作成
 * 2. このコードをコピー＆ペースト
 * 3. SLACK_WEBHOOK_URL を設定
 * 4. トリガーを設定（5分おきに実行）
 */

// ============================================
// 設定項目
// ============================================

// Slack Incoming Webhook URL（後で設定）
const SLACK_WEBHOOK_URL = 'YOUR_SLACK_WEBHOOK_URL_HERE';

// 通知する時間（分前）- 複数設定で段階的に通知
const NOTIFY_MINUTES_BEFORE_LIST = [15, 10, 5];

// チェック間隔（分）- トリガーの間隔と合わせる
const CHECK_INTERVAL_MINUTES = 5;

// ============================================
// メイン処理
// ============================================

/**
 * メイン関数 - トリガーから呼び出される
 */
function checkUpcomingEvents() {
  const now = new Date();
  const calendar = CalendarApp.getDefaultCalendar();

  // 通知対象の最大時間 + バッファを含む範囲で予定を取得
  const maxMinutes = Math.max(...NOTIFY_MINUTES_BEFORE_LIST);
  const startTime = now;
  const endTime = new Date(now.getTime() + (maxMinutes + CHECK_INTERVAL_MINUTES) * 60 * 1000);

  // カレンダーから予定を取得
  const events = calendar.getEvents(startTime, endTime);

  // 各予定について通知タイミングをチェック
  events.forEach(event => {
    // 終日イベントはスキップ
    if (event.isAllDayEvent()) {
      return;
    }

    // イベント開始までの残り時間（分）を計算
    const eventStartTime = event.getStartTime().getTime();
    const remainingMinutes = Math.round((eventStartTime - now.getTime()) / (60 * 1000));

    // 該当する通知タイミングを探す
    const matchedTiming = findMatchingNotifyTiming(remainingMinutes);

    if (matchedTiming === null) {
      return;
    }

    // 既に通知済みかチェック
    if (isAlreadyNotified(event, matchedTiming)) {
      return;
    }

    // Slackに通知
    sendSlackNotification(event, matchedTiming);

    // 通知済みとしてマーク
    markAsNotified(event, matchedTiming);
  });
}

/**
 * 残り時間から該当する通知タイミングを探す
 * 例: 残り14分 → 15分前通知、残り9分 → 10分前通知
 */
function findMatchingNotifyTiming(remainingMinutes) {
  // 通知タイミングを降順にソート（15, 10, 5）
  const sortedTimings = [...NOTIFY_MINUTES_BEFORE_LIST].sort((a, b) => b - a);

  for (const timing of sortedTimings) {
    // 各タイミングに対して、timing〜timing+CHECK_INTERVAL_MINUTES の範囲をチェック
    // 例: 15分前通知 → 残り15〜19分の時に発火
    if (remainingMinutes >= timing && remainingMinutes < timing + CHECK_INTERVAL_MINUTES) {
      return timing;
    }
  }

  return null;
}

/**
 * Slackに通知を送信
 */
function sendSlackNotification(event, minutesBefore) {
  const title = event.getTitle();
  const startTime = event.getStartTime();
  const location = event.getLocation();
  const description = event.getDescription();

  // 時刻をフォーマット
  const timeStr = Utilities.formatDate(startTime, 'Asia/Tokyo', 'HH:mm');

  // 残り時間に応じた絵文字を選択
  const urgencyEmoji = getUrgencyEmoji(minutesBefore);

  // メッセージを構築
  let message = `${urgencyEmoji} *${title}*\n`;
  message += `⏰ ${timeStr} 開始（あと${minutesBefore}分）\n`;

  if (location) {
    message += `📍 ${location}\n`;
  }

  // Google Meet リンクがあれば追加
  const meetUrl = extractMeetUrl(event);
  if (meetUrl) {
    message += `💻 <${meetUrl}|Google Meetに参加>\n`;
  }

  if (description) {
    // 説明は最初の100文字まで
    const shortDesc = description.substring(0, 100);
    message += `\n${shortDesc}${description.length > 100 ? '...' : ''}`;
  }

  // Slack Webhook に送信
  const payload = {
    text: message,
    unfurl_links: false
  };

  const options = {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload)
  };

  try {
    UrlFetchApp.fetch(SLACK_WEBHOOK_URL, options);
    console.log(`通知送信完了: ${title}`);
  } catch (error) {
    console.error(`通知送信エラー: ${error.message}`);
  }
}

/**
 * Google Meet URLを抽出
 */
function extractMeetUrl(event) {
  // カレンダーイベントからMeet URLを取得
  try {
    const eventId = event.getId().split('@')[0];
    const calendarId = CalendarApp.getDefaultCalendar().getId();
    const eventDetails = Calendar.Events.get(calendarId, eventId);

    if (eventDetails.hangoutLink) {
      return eventDetails.hangoutLink;
    }
  } catch (e) {
    // Calendar API が有効でない場合はスキップ
  }

  // 説明文からMeet URLを探す
  const description = event.getDescription() || '';
  const meetMatch = description.match(/https:\/\/meet\.google\.com\/[a-z-]+/);
  if (meetMatch) {
    return meetMatch[0];
  }

  return null;
}

// ============================================
// 重複通知防止
// ============================================

/**
 * 通知済みかチェック
 */
function isAlreadyNotified(event, minutesBefore) {
  const cache = CacheService.getScriptCache();
  const key = getEventCacheKey(event, minutesBefore);
  return cache.get(key) !== null;
}

/**
 * 通知済みとしてマーク
 */
function markAsNotified(event, minutesBefore) {
  const cache = CacheService.getScriptCache();
  const key = getEventCacheKey(event, minutesBefore);
  // 1時間キャッシュ（同じイベントへの重複通知を防止）
  cache.put(key, 'notified', 3600);
}

/**
 * イベントのキャッシュキーを生成（通知タイミングごとに別キー）
 */
function getEventCacheKey(event, minutesBefore) {
  return `notified_${event.getId()}_${event.getStartTime().getTime()}_${minutesBefore}min`;
}

/**
 * 残り時間に応じた絵文字を返す
 */
function getUrgencyEmoji(minutesBefore) {
  if (minutesBefore <= 5) {
    return '🔴';  // 5分前: 赤（急ぎ）
  } else if (minutesBefore <= 10) {
    return '🟡';  // 10分前: 黄
  } else {
    return '📅';  // 15分前: カレンダー
  }
}

// ============================================
// セットアップ用関数
// ============================================

/**
 * トリガーを設定する（初回のみ実行）
 */
function setupTrigger() {
  // 既存のトリガーを削除
  const triggers = ScriptApp.getProjectTriggers();
  triggers.forEach(trigger => {
    if (trigger.getHandlerFunction() === 'checkUpcomingEvents') {
      ScriptApp.deleteTrigger(trigger);
    }
  });

  // 5分おきに実行するトリガーを作成
  ScriptApp.newTrigger('checkUpcomingEvents')
    .timeBased()
    .everyMinutes(5)
    .create();

  console.log('トリガーを設定しました（5分おきに実行）');
}

/**
 * テスト用：手動で通知をテスト
 */
function testNotification() {
  const payload = {
    text: '🔔 テスト通知\n\nこのメッセージが届いていれば、Slack連携は正常に動作しています！'
  };

  const options = {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload)
  };

  try {
    UrlFetchApp.fetch(SLACK_WEBHOOK_URL, options);
    console.log('テスト通知を送信しました');
  } catch (error) {
    console.error(`エラー: ${error.message}`);
    throw new Error('Webhook URLを確認してください');
  }
}

/**
 * テスト用：次の予定を確認
 */
function testCheckEvents() {
  const now = new Date();
  const endTime = new Date(now.getTime() + 60 * 60 * 1000); // 1時間後まで

  const calendar = CalendarApp.getDefaultCalendar();
  const events = calendar.getEvents(now, endTime);

  console.log(`今後1時間の予定: ${events.length}件`);
  events.forEach(event => {
    console.log(`- ${event.getTitle()} (${event.getStartTime()})`);
  });
}
