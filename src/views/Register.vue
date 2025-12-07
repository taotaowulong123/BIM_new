<template>
  <div style="height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; background-image: url('/img.png'); background-size: cover; background-position: center; background-repeat: no-repeat;">
    <div style="display: flex; flex-direction: column; align-items: center; width: 50%; margin-bottom: 30px; margin-top: -30px;">
      <div>
        <img src="@/assets/logo.png" alt="Logo" style="width: 100px; height: 100px; margin-bottom: 10px;">
      </div>
      <div style="text-align: center; margin-top: 6px;">
        <p style="font-size: 45px; font-weight: bold; margin-bottom: 10px;"> 结 构 健 康 监 测 系 统 </p>
        <p style="font-size: 35px; font-weight: bold; white-space: nowrap; margin-bottom: 20px; font-family: 'Lucida Calligraphy', cursive, serif, sans-serif;">Structural Health Monitoring System</p>
      </div>
    </div>

    <div style="display: flex; background-color: rgba(255, 255, 255, 0.4); width: 50%; border-radius: 10px; overflow: hidden">
      <div style="flex: 1">
        <img src="@/assets/register.png" alt="" style="width: 100%">
      </div>
      <div style="flex: 1; display: flex; align-items: center; justify-content: center">
        <el-form :model="user" style="width: 80%" :rules="rules" ref="registerRef">
          <div style="font-size: 24px; font-weight: bold; text-align: center; margin-bottom: 30px">欢迎注册后台管理系统</div>
          <el-form-item prop="username" style="margin-bottom: 20px;">
            <el-input prefix-icon="el-icon-user" size="medium" placeholder="请输入账号" v-model="user.username"></el-input>
          </el-form-item>
          <el-form-item prop="password" style="margin-bottom: 20px;">
            <el-input prefix-icon="el-icon-lock" size="medium" show-password placeholder="请输入密码" v-model="user.password"></el-input>
          </el-form-item>
          <el-form-item prop="confirmPass" style="margin-bottom: 20px;">
            <el-input prefix-icon="el-icon-lock" size="medium" show-password placeholder="请确认密码" v-model="user.confirmPass"></el-input>
          </el-form-item>
          <el-form-item>
            <el-button type="info" style="width: 100%" @click="register">注 册</el-button>
          </el-form-item>
          <div style="display: flex">
            <div style="flex: 1">已经有账号了？请 <span style="color: #0f9876; cursor: pointer" @click="$router.push('/login')">登录</span></div>
          </div>
        </el-form>
      </div>
    </div>

  </div>
</template>

<script>

export default {
  name: "Register",
  data() {
    // 验证码校验
    const validatePassword = (rule, confirmPass, callback) => {
      if (confirmPass === '') {
        callback(new Error('请确认密码'))
      } else if (confirmPass !== this.user.password) {
        callback(new Error('两次输入的密码不一致'))
      } else {
        callback()
      }
    }
    return {
      user: {
        username: '',
        password: '',
        confirmPass: ''
      },
      rules: {
        username: [
          { required: true, message: '请输入账号', trigger: 'blur' },
        ],
        password: [
          { required: true, message: '请输入密码', trigger: 'blur' },
        ],
        confirmPass: [
          { validator: validatePassword, trigger: 'blur' }
        ],
      }
    }
  },
  created() {

  },
  methods: {
    register() {
      this.$refs['registerRef'].validate((valid) => {
        if (valid) {
          // 验证通过
          this.$request.post('/register', this.user).then(res => {
            if (res.code === '200') {
              this.$router.push('/login')
              this.$message.success('注册成功')
            } else {
              this.$message.error(res.msg)
            }
          })
        }
      })
    }
  }
}
</script>

<style scoped>

</style>