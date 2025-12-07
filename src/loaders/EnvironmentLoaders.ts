import { App } from "../App";


export class EnvironmentLoaders {

    public static Loader( url: string) 
    {
        fetch(url).then((response)=>{
            return response.json();
        }).then((datas)=>{
            App.scene.openEmviorment(datas)
            URL.revokeObjectURL(url);
        })
    }
}