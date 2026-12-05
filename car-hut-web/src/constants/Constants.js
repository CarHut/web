// Base URL of the CarHut backend API (monolith, all endpoints under /api).
// Override at build time with REACT_APP_API_BASE_URL, e.g. https://carhut.example.com/api
const apiBaseUrl = (process.env.REACT_APP_API_BASE_URL || 'http://localhost:8080/api').replace(/\/+$/, '');

// ws(s)://<host>/api/chat/ws derived from the API base URL (http -> ws, https -> wss).
const deriveSocketAddress = (baseUrl) => {
    try {
        const url = new URL(baseUrl, window.location.origin);
        url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
        return `${url.toString().replace(/\/+$/, '')}/chat/ws`;
    } catch (e) {
        return 'ws://localhost:8080/api/chat/ws';
    }
};

const Constants = {
    apiBaseUrl: apiBaseUrl,
    socketAddress: deriveSocketAddress(apiBaseUrl),
    // Address of this web app (used for full-page redirects).
    webAddress: `${window.location.origin}/`
};

export default Constants;
