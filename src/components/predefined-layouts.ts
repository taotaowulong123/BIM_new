import {
    ComponentItemConfig,
    ItemType,
    LayoutConfig,
    StackItemConfig,
} from "golden-layout";
import i18n from "../i18n";

const t = (key: string) => (i18n.global.t(key) as string);

// 组件类型 → i18n 标题 key 的映射，供运行时根据 locale 重写面板标题
export const componentTitleKeyMap: Record<string, string> = {
    ProjectViewComponent: "layout.filter",
    AttributeView: "layout.info",
    TaskPanel: "layout.task",
    View3D: "layout.view3D",
};

const buildMiniRowConfig = (): LayoutConfig => ({
    root: {
        type: ItemType.row,
        content: [
            {
                type: ItemType.column,
                width: 9,
                minWidth: 1,
                content: [
                    {
                        type: "component",
                        title: t("layout.filter"),
                        header: { show: "top", popout: false },
                        componentType: "ProjectViewComponent",
                        componentState: {  },
                        height: 30,
                        isClosable: false
                    },
                    {
                        type: "component",
                        title: t("layout.info"),
                        header: { show: "top", popout: false },
                        componentType: "AttributeView",
                        componentState: {  },
                        isClosable: false
                    },
                    {
                        type: "component",
                        title: "检测任务",
                        header: { show: "top", popout: false },
                        componentType: "TaskPanel",
                        componentState: {  },
                        isClosable: false
                    }
                ]
            },
            {
                type: "component",
                title: t("layout.view3D"),
                header: { show: false },  // 隐藏标题
                componentType: "View3D",
                componentState: {  },
            },
        ],
    },
});

export const prefinedLayouts = {
    get miniRow() {
        return buildMiniRowConfig();
    },
}
