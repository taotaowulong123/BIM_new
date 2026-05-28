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
        // FormData 请求不覆盖 Content-Type，让浏览器自动设置 boundary
        if (!(config.data instanceof FormData)) {
            config.headers['Content-Type'] = 'application/json;charset=utf-8';
        }
        let user = JSON.parse(localStorage.getItem("honey-user") || '{}');
        config.headers['token'] = user.token;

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
                // 开发/演示环境不要因为监测数据接口未登录而整页跳到 /login，
                // 否则 hash 路由会变成 /login#/xxx，表现为页面自动跳回。
                if (!import.meta.env.DEV && window.location.hash !== '#/login') {
                    window.location.hash = '#/login';
                }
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
