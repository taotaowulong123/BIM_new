import {
    ComponentItemConfig,
    ItemType,
    LayoutConfig,
    StackItemConfig,
} from "golden-layout";

const miniRowConfig: LayoutConfig = {
    root: {
        type: ItemType.row,
        content: [
            {
                type: ItemType.column,
                width: 10,
                minWidth: 1,
                content: [
                    {
                        type: "component",
                        title: "Element Filter",
                        header: { show: "top", popout: false },
                        componentType: "ProjectViewComponent",
                        componentState: {  },
                        height: 30,
                        isClosable: false
                    },
                    {
                        type: "component",
                        title: "Element Info",
                        header: { show: "top", popout: false },
                        componentType: "AttributeView",
                        componentState: {  },
                        isClosable: false
                    }
                ]
            },
            {
                type: "component",
                title: "Model View",
                header: { show: false },  // 隐藏标题
                componentType: "View3D",
                componentState: {  },
            },
        ],
    },
};

export const prefinedLayouts = {
    miniRow: miniRowConfig,
}