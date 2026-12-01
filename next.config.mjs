/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'assets.uberdesigner.ai', pathname: '/easylog/**' }],
  },
  allowedDevOrigins: ['127.0.0.1'],
  async redirects() {
    return [
      { source: "/showcase/ximen-premiere", destination: "/showcase/ximen-premiere/index.html", permanent: false },
      { source: "/showcase/rongan-after-rain", destination: "/showcase/rongan-after-rain/index.html", permanent: false },
      { source: "/showcase/galactic-drift", destination: "/showcase/galactic-drift/index.html", permanent: false },
      { source: "/showcase/course-of-empire", destination: "/showcase/course-of-empire/index.html", permanent: false },
    ];
  },
  async rewrites() {
    return [
      { source: "/showcase/suprise-demo", destination: "/showcase/suprise-demo/index.html" },
      { source: "/showcase/suprise-demo/:scene(afterlight|night-market|vertigo|ignition|aerie|summertide|aurelia|neo-taipei|kowloon|raohe|kurobe|shirasagi|tsukikage|hanami|hallstatt|ginzan|riverbend|moonbridge)", destination: "/showcase/suprise-demo/:scene/index.html" },
      { source: "/showcase/easylog", destination: "/showcase/easylog/index.html" },
      { source: "/showcase/easylog/", destination: "/showcase/easylog/index.html" },
      {
        source: '/showcase/cod2',
        destination: '/showcase/cod2/index.html',
      },
      {
        source: '/showcase/cod2/',
        destination: '/showcase/cod2/index.html',
      },
      {
        source: '/showcase/pulsesync',
        destination: '/showcase/pulsesync/index.html',
      },
      {
        source: '/showcase/pulsesync/',
        destination: '/showcase/pulsesync/index.html',
      },
      {
        source: '/showcase/room',
        destination: '/showcase/room/index.html',
      },
      {
        source: '/showcase/room/',
        destination: '/showcase/room/index.html',
      },
      {
        source: '/showcase/untamed',
        destination: '/showcase/untamed/index.html',
      },
      {
        source: '/showcase/untamed/',
        destination: '/showcase/untamed/index.html',
      },
      {
        source: '/showcase/mma',
        destination: '/showcase/mma/index.html',
      },
      {
        source: '/showcase/mma/',
        destination: '/showcase/mma/index.html',
      },
      {
        source: '/showcase/colorful_kart',
        destination: '/showcase/colorful_kart/index.html',
      },
      {
        source: '/showcase/colorful_kart/',
        destination: '/showcase/colorful_kart/index.html',
      },
      {
        source: '/showcase/bpd',
        destination: '/showcase/bpd/index.html',
      },
      {
        source: '/showcase/bpd/',
        destination: '/showcase/bpd/index.html',
      },
      {
        source: '/showcase/mini_fantasy',
        destination: '/showcase/mini_fantasy/index.html',
      },
      {
        source: '/showcase/mini_fantasy/',
        destination: '/showcase/mini_fantasy/index.html',
      },
      {
        source: '/showcase/taiwan_night_market',
        destination: '/showcase/taiwan_night_market/index.html',
      },
      {
        source: '/showcase/taiwan_night_market/',
        destination: '/showcase/taiwan_night_market/index.html',
      },
    ];
  },
};

export default nextConfig;
