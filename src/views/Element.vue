<template>
    <div>
        <el-menu router style="border: none" :default-active="$route.path">
            <el-menu-item index="/">
              <template slot="title">
                <i class="el-icon-house"></i>
                <span>系统首页</span>
                </template>
            </el-menu-item>
            <el-menu-item index="/Element">系统首页</el-menu-item>
            <el-menu-item>系统首页</el-menu-item>
            <el-menu-item>系统首页</el-menu-item>
  
            <el-submenu>
              <template slot="title">
              <i class="el-icon-menu"></i>
              <span>信息管理</span>
              </template>
             <el-menu-item>用户信息</el-menu-item>
            </el-submenu>
          </el-menu>

        <el-row>
            <el-col :span="12">
                <div style="width: 100%; height: 300px; background-color: dodgerblue"></div>
            </el-col>
            <el-col :span="12">
                <div style="'width: 100%; height: 300px; background-color: red"></div>
            </el-col>
        </el-row>

        <el-row>
            <el-col :span="24">
                <el-button>Element独特的按钮</el-button>
                <el-button type="primary">主要按钮</el-button>
                <el-button type="danger">危险按钮</el-button>
                <el-button type="warning">警告按钮</el-button>
                <el-button type="info">信息按钮</el-button>
                <el-button type="success">成功按钮</el-button>

                <el-button type="primary" plain>主要按钮</el-button>
                <el-button type="primary"  plain round>主要按钮</el-button>
                <el-button circle icon="el-icon-edit" type="primary"></el-button>
                <el-button circle icon="el-icon-delete" type="danger"></el-button>
            </el-col>
        </el-row>

        <el-row style="margin-top:20px">
            <el-col>
                <el-input style="width: 200px" v-model="value" placeholder="请输入内容"></el-input>
                <el-input type="textarea" style="width: 200px" v-model="value1"></el-input>
                <textarea name="" id="" cols="30" rows="10"></textarea>
                <el-input show-password style="width: 200px" v-model="password" placeholder="请输入密码"></el-input>
                <el-input style="width: 200px" v-model="value" placeholder="请输入内容" prefix-icon="el-icon-search"></el-input>
                <el-input clearable style="width: 200px" v-model="value" placeholder="请输入内容" suffix-icon="el-icon-search"></el-input>
                <el-button>搜索</el-button>

            </el-col>
        </el-row>

        <el-row style="margin:20px 0">
            <el-autocomplete style="width: 300px" placeholder="请输入内容，我来帮你猜一猜" :fetch-suggestions="querySearch" 
            :trigger-on-focus="false" v-model="value3"></el-autocomplete>

            <el-select v-model="value" placeholder="请选择">
                <el-option value="青哥哥"></el-option>
                <el-option value="亲哥哥"></el-option>
                <el-option value="情哥哥"></el-option>
              </el-select>
              
              <el-select v-model="select" @change="changeSelect">
                <el-option v-for="item in fruits" :key="item.id" :value="item.name">
                </el-option>
              </el-select>

              <!-- <el-select v-model="select1" @change="changeSelectUser" multiple>
                <el-option v-for="item in users" :key="item.card" :label="item.label" :value="item.card">
                </el-option>
              </el-select> -->

              <el-select v-model="select2" @change="changeSelectUser" filterable>
                <el-option v-for="item in users" :key="item.card" :label="item.label" :value="item.card">
                </el-option>
              </el-select>
        </el-row>
        
        <el-row>
            <el-radio-group v-model="radio" @change="changeRadio">
                <el-radio label="男"></el-radio>
                <el-radio label="女"></el-radio>
              </el-radio-group>
        </el-row>
    </div>

</template>

<script>
    export default {
        name:'Element',
        data(){
            return{
                value:'',
                value1:'',
                password:'',
                value3:'',
                coffees: [{ value: '1星巴克咖啡' },{ value: '1栖巢咖啡' }, {value: '2瑞幸咖啡'}, {value: '3库迪咖啡'}],// 值必须带value
                select:'',
                select1:'',
                select2:'',
                fruits:[
                    {name:'苹果', id:1},
                    {name:'橘子', id:2},
                    {name:'橙子', id:3},
                    {name:'青哥哥', id:4},
                ],
                users:[
                    {label:'苹果', card:1231312412},
                    {label:'橘子', card:1231245321},
                    {label:'橙子', card:1234124512},
                    {label:'青哥哥', card:124353253},
                ],
                radio:''
            }
        },
        methods:{
            querySearch(query, cb) {  // callback
            let result =  query ? this.coffees.filter(v => v.value.includes(query)) : this.coffees
            console.log(result)
            cb(result);
            },
            changeSelect(){
            console.log(this.select)
            },
            changeSelectUser(){
            console.log(this.select1)
            },
            changeRadio(){
                alert(this.radio)
            }
    }
}
</script>