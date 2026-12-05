import apiClient, { clearSession } from '../../api/apiClient.js';
import Constants from '../../constants/Constants.js';
import SocketAPI from '../../messaging/SocketAPI.js';

/** Stores the token, loads the profile (GET /users/me) for username + userId and opens the chat socket. */
const startSession = async (token) => {
    localStorage.setItem('token', token);
    const me = await apiClient.get('/users/me');
    localStorage.setItem('username', me.username);
    localStorage.setItem('userId', me.id);
    SocketAPI.connectToSocket();
    localStorage.setItem('socket', 'connected');
    try {
        const chats = await SocketAPI.fetchChats();
        localStorage.setItem('chats', JSON.stringify(chats));
    } catch (error) {
        console.log(`[AuthUtil] - Cannot fetch chats after login. ${error}`);
    }
    window.dispatchEvent(new Event("storage"));
    return me;
};

const AuthUtil = {
    /** Username/password login. Returns true on success, false on wrong credentials or any error. */
    login: async (username, password) => {
        try {
            const token = await apiClient.post('/auth/login', { username: username, password: password },
                { auth: false, redirectOn401: false });
            if (typeof token !== 'string' || token.length === 0) {
                return false;
            }
            await startSession(token);
            return true;
        }
        catch (error) {
            console.log(error);
            clearSession();
            return false;
        }
    },
    /** There is no server-side logout (stateless JWT): forget the session locally. */
    logout: async () => {
        SocketAPI.disconnect();
        clearSession();
        window.dispatchEvent(new Event("storage"));
    },
    checkAuth: (...params) => {
        return Promise.resolve();
    },
    getPermissions: () => {
        return Promise.resolve();
    },
    /** Exchanges the Google authorization code for a CarHut JWT (plain text). */
    oauth2GoogleLogin: async (code) => {
        try {
            const token = await apiClient.get('/auth/google/token', { query: { code: code }, auth: false, redirectOn401: false });
            await startSession(token);
            window.location.replace(Constants.webAddress + 'mainPage');
        } catch (error) {
            console.log(`[AuthUtil][oauth2GoogleLogin] - Google login failed. ${error}`);
            clearSession();
            window.location.replace(Constants.webAddress + 'login');
        }
    },
    /** Opens Google's consent page; the URL comes back as plain text. Returns false when Google login is not configured. */
    initiateOauth2GoogleLogin: async () => {
        try {
            const redirectUrl = await apiClient.get('/auth/google/authorization-url', { auth: false, redirectOn401: false });
            window.open(redirectUrl);
            return true;
        } catch (error) {
            console.log(`[AuthUtil][initiateOauth2GoogleLogin] - ${error}`);
            return false;
        }
    }
};

export default AuthUtil;
