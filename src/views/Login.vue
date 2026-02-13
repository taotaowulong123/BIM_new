<template>
  <div style="height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; background-image: url('/school.jpg'); background-size: cover; background-position: center; background-repeat: no-repeat;">
    <div style="display: flex; flex-direction: column; align-items: center; width: 50%; margin-bottom: 30px; margin-top: -30px;">
      <div>
        <i class="fas fa-graduation-cap" style="font-size: 80px; color: #1e3d59; margin-bottom: 10px;"></i>
      </div>
      <div style="text-align: center; margin-top: 6px;">
        <p style="font-size: 45px; font-weight: bold; margin-bottom: 10px;"> Structural Health Monitoring System </p>
        <p style="font-size: 35px; font-weight: bold; white-space: nowrap; margin-bottom: 20px; font-family: 'Lucida Calligraphy', cursive, serif, sans-serif;">Structural Health Monitoring System</p>
      </div>
    </div>

    <div style="display: flex; background-color: rgba(255, 255, 255, 0.4); width: 50%; border-radius: 10px; overflow: hidden">
      <div style="flex: 1">
        <img src="@/assets/login_logo.png" alt="" style="width: 100%">
      </div>
      <div style="flex: 1; display: flex; align-items: center; justify-content: center">
        <el-form :model="user" style="width: 80%" :rules="rules" ref="loginRef">
          <div style="font-size: 24px; font-weight: bold; text-align: center; margin-bottom: 30px">Welcome to Login</div>
          <el-form-item prop="username" style="margin-bottom: 20px;">
            <el-input prefix-icon="el-icon-user" size="medium" placeholder="Enter username" v-model="user.username"></el-input>
          </el-form-item>
          <el-form-item prop="password" style="margin-bottom: 20px;">
            <el-input prefix-icon="el-icon-lock" size="medium" show-password placeholder="Enter password" v-model="user.password"></el-input></el-input>
          </el-form-item>
          <el-form-item prop="code" style="margin-bottom: 20px;">
            <div style="display: flex">
              <el-input placeholder="Enter verification code" prefix-icon="el-icon-circle-check" size="medium" style="flex: 1" v-model="user.code"></el-input>
              <div style="flex: 1; height: 36px">
                <valid-code @update:value="getCode" />
              </div>
            </div>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" style="width: 100%" @click="login">Login</el-button>
          </el-form-item>
          <div style="display: flex; margin-top: 20px;">
            <div style="flex: 1">Don't have an account? <span style="color: #0f9876; cursor: pointer" @click="$router.push('/register')">Register</span></div>
            <div style="flex: 1; text-align: right"><span style="color: #0f9876; cursor: pointer" @click="handleForgetPass">Forgot Password</span></div>
          </div>
        </el-form>
      </div>
    </div>

    <el-dialog title="Forgot Password" :visible.sync="forgetPassDialogVis" width="30%">
      <el-form :model="forgetUserForm" label-width="80px" style="padding-right: 20px">
        <el-form-item label="Username">
          <el-input v-model="forgetUserForm.username" autocomplete="off" placeholder="Enter username"></el-input>
        </el-form-item>
        <el-form-item label="Phone">
          <el-input v-model="forgetUserForm.phone" autocomplete="off" placeholder="Enter phone number"></el-input>
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button @click="forgetPassDialogVis = false">Cancel</el-button>
        <el-button type="primary" @click="resetPassword">Confirm</el-button>
      </div>
    </el-dialog>

  </div>
</template>


<script>
import ValidCode from "../components/ValidCode.vue";
import router from "../router";

export default {
  name: "Login",
  components: {
    ValidCode
  },
  data() {
    // 验证码校验
    const validateCode = (rule, value, callback) => {
      if (value === '') {
        callback(new Error('Please enter verification code'))
      } else if (value.toLowerCase() !== this.code) {
        callback(new Error('Incorrect verification code'))
      } else {
        callback()
      }
    }

    return {
      forgetUserForm: {},    // 忘记密码的表单数据
      forgetPassDialogVis: false,
      code: '',  // 验证码组件传递过来的code
      user: {
        code: '',   // 表单里用户输入的code 验证码
        username: '',
        password: ''
      },
      rules: {
        username: [
          { required: true, message: 'Please enter username', trigger: 'blur' },
        ],
        password: [
          { required: true, message: 'Please enter password', trigger: 'blur' },
        ],
        code: [
          { validator: validateCode, trigger: 'blur' }
        ],
      }
    }
  },
  created() {

  },
  methods: {
    handleForgetPass(){
      this.forgetUserForm = {}
      this.forgetPassDialogVis = true
    },
    resetPassword() {
      console.log('Reset Password Request:', this.forgetUserForm);
      this.$request.put('/password', this.forgetUserForm).then(res => {
        if (res.code === '200') {
          this.$message.success('Password reset successfully')
          this.forgetPassDialogVis = false
        } else {
          this.$message.error(res.msg)
        }
      })
    },
    getCode(code) {
      this.code = code.toLowerCase()
    },
    login() {
      this.$refs['loginRef'].validate((valid) => {
        if (valid) {
          // 验证通过
          this.$request.axiosInstance.post('/login', this.user).then(res => {
            if (res.code === '200') {
              this.$router.push('/model')
              this.$message.success('Login successful')
              localStorage.setItem("honey-user", JSON.stringify(res.data))  // 存储用户数据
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
