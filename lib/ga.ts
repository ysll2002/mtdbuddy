// Google Analytics without cookies. The privacy policy (section 6) says so, so
// keep the two in step.
//
// Consent is "denied" for everything, which is Google's own switch for running
// without cookies. GA then gets anonymous pings that it leaves out of its
// reports, so GA shows next to nothing. That is accepted: visits, sign-ups and
// where they came from are counted in analytics_events. Two things that looked
// like a middle way were tried on 2 January 2027 and do not work in GA4:
// `client_storage: 'none'` still writes both cookies, and cookie flags that
// expire the cookie at once stop GA sending anything.
//
// The first lines delete the cookies set for visitors before 2 January 2027.

export function gaSetup(gaId: string): string {
  const old = ['_ga', `_ga_${gaId.replace(/^G-/, '')}`];
  return `
(function () {
  var host = location.hostname.split('.'), names = ${JSON.stringify(old)};
  names.forEach(function (name) {
    document.cookie = name + '=; path=/; max-age=0';
    for (var i = 0; i < host.length - 1; i++) {
      document.cookie = name + '=; path=/; max-age=0; domain=.' + host.slice(i).join('.');
    }
  });
})();
window.dataLayer = window.dataLayer || [];
function gtag(){window.dataLayer.push(arguments);}
window.gtag = gtag;
gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
gtag('js', new Date());
gtag('config', '${gaId}', { allow_google_signals: false, allow_ad_personalization_signals: false });
`;
}
