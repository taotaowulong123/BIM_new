import { createRouter, createWebHashHistory } from 'vue-router';

const Manager = () => import('@/views/Manager.vue');
const Auth = () => import('@/views/manager/Auth.vue');
const Model = () => import('@/views/manager/Model.vue');
const Login = () => import('@/views/Login.vue');
const Register = () => import('@/views/Register.vue');
const NewCharts = () => import('@/views/manager/NewCharts/NewCharts.vue');
const Charts = () => import('@/views/manager/NewCharts/Charts.vue');
const Charts1 = () => import('@/views/manager/NewCharts/Charts1.vue');
const Charts2 = () => import('@/views/manager/NewCharts/Charts2.vue');
const Wind = () => import('@/views/manager/Wind.vue');
const Home = () => import('@/views/manager/Home.vue');
const PointCloud = () => import('@/views/pointcloud/PointCloud.vue');
const FieldApp = () => import('@/views/field/FieldApp.vue');

// 配置路由
const routes = [
    {
        path: '/',
        name: 'Manager',
        meta: { keepAliveRoot: true },
        component: Manager,
        redirect: '/model',
        children: [
            {
                path: 'model',
                name: 'Model',
                meta: { name: '模型展示', keepAlive: true },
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
                redirect: { name: 'realDate' },
                children: [
                    {
                        path: 'charts',
                        name: 'realDate',
                        meta: { name: '监测数据' },
                        component: Charts
                    },
                    {
                        path: 'charts1',
                        name: 'Charts1',
                        meta: { name: '监测数据' },
                        component: Charts1
                    },
                    {
                        path: 'charts2',
                        name: 'Charts2',
                        meta: { name: '监测数据' },
                        component: Charts2
                    }
                ]
            },
            { path: 'home', name: 'Home', meta: { name: '系统' }, component: Home },
            { path: 'wind', name: 'Wind', meta: { name: '监测数据' }, component: Wind },
            { path: 'point-cloud', name: 'PointCloud', component: PointCloud },
        ]
    },
    { path: '/login', name: 'Login', component: Login },
    { path: '/register', name: 'Register', meta: { name: '注册' }, component: Register },
    { path: '/field', name: 'Field', component: FieldApp },
];

// 创建路由实例
const router = createRouter({
    history: createWebHashHistory(),
    routes
});

// 路由守卫（如无权限逻辑，可简化）
router.beforeEach((to) => {
    let adminPaths = ['/user'];
    let user = JSON.parse(localStorage.getItem('honey-user') || '{}');
    if (user.role !== '管理员' && adminPaths.includes(to.path)) {
        return '/403';
    }
});

export default router;
