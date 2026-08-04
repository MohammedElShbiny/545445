const https = require('https');
https.get('https://raw.githubusercontent.com/huraypositive/isens-android-sdk/master/README.md', (res) => {
  let data = '';
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => { console.log(data); });
});
