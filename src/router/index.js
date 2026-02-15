import { createRouter, createWebHashHistory } from 'vue-router';
import { defineAsyncComponent } from 'vue'; // 用于异步组件

// 导入需要的组件
const Manager = defineAsyncComponent(() => import('@/views/Manager.vue'));
const Auth = defineAsyncComponent(() => import('@/views/manager/Auth.vue'));
const Model = defineAsyncComponent(() => import('@/views/manager/Model.vue')); // ✅ 默认展示3D模型页面
const Login = defineAsyncComponent(() => import('@/views/Login.vue'));
const Register = defineAsyncComponent(() => import('@/views/Register.vue'));
const NewCharts = defineAsyncComponent(() => import('@/views/manager/NewCharts/NewCharts.vue'));
const Charts = defineAsyncComponent(() => import('@/views/manager/NewCharts/Charts.vue'));
const Charts1 = defineAsyncComponent(() => import('@/views/manager/NewCharts/Charts1.vue'));
const Charts2 = defineAsyncComponent(() => import('@/views/manager/NewCharts/Charts2.vue'));
const Wind = defineAsyncComponent(() => import('@/views/manager/Wind.vue'));
const Home = defineAsyncComponent(() => import('@/views/manager/Home.vue'));
const PointCloud = defineAsyncComponent(() => import('@/views/pointcloud/PointCloud.vue'));
// 配置路由
const routes = [
    {
        path: '/',
        name: 'Manager',
        component: Manager,
        redirect: '/model',
        children: [
            {
                path: 'model',
                name: 'Model',
                meta: { name: '模型展示' },
                component: Model
            },
            {
                path: '403',
                name: 'Auth',
                meta: { name: '无权限' },
                component: Auth
            },
            {
                path: 'NewCharts',
                name: 'NewCharts',
                meta: { name: '监测数据' },
                component: NewCharts,
                redirect: '/NewCharts/charts',
                children: [
                    { path: 'charts', name: 'realDate', meta: { name: '监测数据' }, component: Charts },
                    { path: 'charts1', name: 'Charts1', meta: { name: '监测数据' }, component: Charts1 },
                    { path: 'charts2', name: 'Charts2', meta: { name: '监测数据' }, component: Charts2 },
                ]
            },
            { path: '/home', name: 'Home', meta: { name: '系统' }, component: Home },
            { path: '/wind', name: 'Wind', meta: { name: '监测数据' }, component: Wind },
            {
                path: '/point-cloud',
                name: 'PointCloud',
                component: PointCloud
            },
        ]
    },
    { path: '/login', name: 'Login', component: Login },
    { path: '/register', name: 'Register', meta: { name: '注册' }, component: Register },
];

// 创建路由实例
const router = createRouter({
    history: createWebHashHistory(),
    routes
});

// 路由守卫（如无权限逻辑，可简化）
router.beforeEach((to, from, next) => {
    let adminPaths = ['/user'];
    let user = JSON.parse(localStorage.getItem('honey-user') || '{}');
    if (user.role !== '管理员' && adminPaths.includes(to.path)) {
        next('/403');
    } else {
        next();
    }
});

export default router;
