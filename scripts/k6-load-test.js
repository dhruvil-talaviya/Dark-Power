import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Trend } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://127.0.0.1:5055/api/v1';

const bootstrapTrend = new Trend('endpoint_bootstrap_ms', true);
const productsTrend = new Trend('endpoint_products_ms', true);
const productDetailTrend = new Trend('endpoint_product_detail_ms', true);
const reviewsTrend = new Trend('endpoint_reviews_ms', true);
const cartTrend = new Trend('endpoint_cart_ms', true);

export const options = {
  stages: [
    { duration: '30s', target: 10 },
    { duration: '35s', target: 25 },
    { duration: '45s', target: 50 },
    { duration: '45s', target: 75 },
    { duration: '65s', target: 100 },
    { duration: '20s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<1000', 'med<300', 'avg<500'],
  },
};

export function setup() {
  const res = http.get(`${BASE_URL}/storefront/bootstrap`, {
    headers: { 'Accept-Encoding': 'gzip' },
  });
  let sampleSlug = 'vanilla-chocolate-dates';
  let sampleVariantId = '';
  let sampleProductId = '';

  if (res.status === 200) {
    try {
      const body = res.json();
      const firstProd = body?.data?.bestSellers?.[0] || body?.data?.featured?.[0];
      if (firstProd) {
        sampleSlug = firstProd.slug || sampleSlug;
        sampleProductId = firstProd._id || '';
        sampleVariantId = firstProd.variants?.[0]?._id || '';
      }
    } catch {
      // Fallback cleanly to defaults
    }
  }

  return { sampleSlug, sampleProductId, sampleVariantId };
}

export default function (data) {
  const commonHeaders = {
    'Accept-Encoding': 'gzip',
    'x-cart-session': `k6_sess_${__VU}`,
  };

  group('Storefront Bootstrap & Config', () => {
    const res = http.get(`${BASE_URL}/storefront/bootstrap`, { headers: commonHeaders });
    bootstrapTrend.add(res.timings.duration);
    check(res, {
      'bootstrap 200': (r) => r.status === 200,
    });
  });

  group('Catalog Browse & Search', () => {
    const listRes = http.get(`${BASE_URL}/products?limit=12`, { headers: commonHeaders });
    productsTrend.add(listRes.timings.duration);
    check(listRes, { 'products list 200': (r) => r.status === 200 });

    const searchRes = http.get(`${BASE_URL}/products?flavour=mango&sort=price_asc`, {
      headers: commonHeaders,
    });
    check(searchRes, { 'products filter 200': (r) => r.status === 200 });
  });

  group('Product Detail & Category', () => {
    const slugs = ['mango-chocolate-dates', 'vanilla-chocolate-dates', 'rose-chocolate-dates'];
    const slug = slugs[__ITER % slugs.length] || data.sampleSlug;
    const detailRes = http.get(`${BASE_URL}/products/${slug}`, { headers: commonHeaders });
    productDetailTrend.add(detailRes.timings.duration);
    check(detailRes, { 'product detail 200': (r) => r.status === 200 });

    const catRes = http.get(`${BASE_URL}/categories/mango`, { headers: commonHeaders });
    check(catRes, { 'category detail 200': (r) => r.status === 200 });
  });

  group('Reviews, CMS, FAQs & Health', () => {
    const revRes = http.get(`${BASE_URL}/reviews`, { headers: commonHeaders });
    reviewsTrend.add(revRes.timings.duration);
    check(revRes, { 'reviews 200': (r) => r.status === 200 });

    const faqRes = http.get(`${BASE_URL}/faqs`, { headers: commonHeaders });
    check(faqRes, { 'faqs 200': (r) => r.status === 200 });

    const aboutRes = http.get(`${BASE_URL}/pages/about`, { headers: commonHeaders });
    check(aboutRes, { 'about cms 200': (r) => r.status === 200 });

    const healthRes = http.get(`${BASE_URL}/health`, { headers: commonHeaders });
    check(healthRes, { 'health 200': (r) => r.status === 200 });
  });

  group('Cart & Shipping Pricing', () => {
    const cartRes = http.get(`${BASE_URL}/cart`, { headers: commonHeaders });
    cartTrend.add(cartRes.timings.duration);
    check(cartRes, { 'cart 200': (r) => r.status === 200 });

    if (data.sampleVariantId) {
      const previewRes = http.post(
        `${BASE_URL}/cart/preview`,
        JSON.stringify({
          items: [
            {
              productId: data.sampleProductId,
              variantId: data.sampleVariantId,
              quantity: 1,
            },
          ],
          deliveryMethod: 'standard',
        }),
        { headers: { ...commonHeaders, 'Content-Type': 'application/json' } }
      );
      check(previewRes, { 'cart preview 200': (r) => r.status === 200 });
    }

    const pinRes = http.get(`${BASE_URL}/shipping/serviceability?pincode=400001&weight=0.5`, {
      headers: commonHeaders,
    });
    check(pinRes, { 'pincode 200': (r) => r.status === 200 });
  });

  sleep(0.5);
}
