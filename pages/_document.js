// pages/_document.js
import Document, { Html, Head, Main, NextScript } from 'next/document';
import { DESIGN_BOOT_SCRIPT, DESIGN_GA_SNIPPET } from '../lib/design';

class MyDocument extends Document {
  render() {
    return (
      <Html suppressHydrationWarning>
        <Head>
          {/* Style refresh A/B test: picks the look before first paint (see lib/design.js) */}
          <script dangerouslySetInnerHTML={{ __html: DESIGN_BOOT_SCRIPT }} />
          {/* Google Tag Manager */}
          <script
            dangerouslySetInnerHTML={{
              __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
              new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
              j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
              'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
              })(window,document,'script','dataLayer','GTM-N62FBMQP');`
            }}
          />
          {/* End Google Tag Manager */}
          {/* Google Analytics */}
          <script async src={`https://www.googletagmanager.com/gtag/js?id=G-MHJ39LXW6P`}></script>
          <script
            dangerouslySetInnerHTML={{
              __html: `
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                ${DESIGN_GA_SNIPPET}
                gtag('config', 'G-MHJ39LXW6P');
              `
            }}
          />
          {/* End Google Analytics */}
          {/* Google AdSense */}
          <script
            async
            src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7359270153499473"
            crossOrigin="anonymous"
          />
          {/* End Google AdSense */}
        </Head>
        <body>
          {/* Google Tag Manager (noscript) */}
          <noscript>
            <iframe
              src="https://www.googletagmanager.com/ns.html?id=GTM-N62FBMQP"
              height="0"
              width="0"
              style={{ display: 'none', visibility: 'hidden' }}
            />
          </noscript>
          {/* End Google Tag Manager (noscript) */}
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}

export default MyDocument;
