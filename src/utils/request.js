import axios from 'axios';

let axiosInstance = null;

// 初始化 axios 实例
const init = (baseURL) => {
    axiosInstance = axios.create({
        baseURL,    // 设置后端接口地址
        timeout: 30000,
    });

    // 请求拦截器
    axiosInstance.interceptors.request.use(config => {
        config.headers['Content-Type'] = 'application/json;charset=utf-8';
        let user = JSON.parse(localStorage.getItem("honey-user") || '{}');
        config.headers['token'] = user.token;  // 设置请求头

        return config;
    }, error => {
        console.error('request error: ' + error);  // for debug
        return Promise.reject(error);
    });

    // 响应拦截器
    axiosInstance.interceptors.response.use(
        response => {
            let res = response.data;

            // 兼容服务端返回的字符串数据
            if (typeof res === 'string') {
                res = res ? JSON.parse(res) : res;
            }

            if (res.code === '401') {
                window.location.href = '/login';  // 跳转到登录页面
            }

            return res;
        },
        error => {
            console.error('response error: ' + error);  // for debug
            return Promise.reject(error);
        }
    );
};

export default {
    init,
    get axiosInstance() {
        if (!axiosInstance) {
            throw new Error('Axios instance not initialized. Call init() first.');
        }
        return axiosInstance;
    },
};
