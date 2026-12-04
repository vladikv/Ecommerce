import {useEffect, useState} from "react";
import {ICategoryItem} from "./types.ts";
import http_common from "../../../../http_common.ts";
import {Link} from "react-router-dom";
import ModalDelete from "../../../common/ModalDelete.tsx";

const CategoryListPage = () => {

    const [list, setList] = useState<ICategoryItem[]>([]);

    const getData = () => {
        http_common
            .get<ICategoryItem[]>("/api/categories")
            .then(resp => {
               setList(resp.data);
            });
    }
    useEffect(() => {
        getData();
    },[]);

    const handleDelete = async (id: number) => {
        try {
            await http_common.delete(`/api/categories/${id}`).then(() => {
                getData();
            });
        } catch (error) {
            console.error("Error deleting category:", error);
        }
    };

    const content = list.map(item => (
        <tr className="bg-white border-b dark:bg-gray-800 dark:border-gray-700" key={item.id}>
            <th scope="row"
                className="px-6 py-4 font-medium text-gray-900 whitespace-nowrap dark:text-white">
                {item.name}
            </th>
            <td className="px-6 py-4">
                {item.description}
            </td>
            <td className="px-6 py-4">
                <Link
                    to={`/admin/category/edit/${item.id}`}
                    className="mr-4 bg-transparent hover:bg-blue-500 text-blue-700 font-semibold hover:text-white py-2 px-4 border border-blue-500 hover:border-transparent rounded">
                    Edit
                </Link>

                <ModalDelete
                    id={item.id}
                    text={item.name}
                    deleteFunc={handleDelete}
                ></ModalDelete>
            </td>
        </tr>
    ));


    return (
        <>
            <div className="mx-auto max-w-2xl lg:text-center">
                <h1 className={"mt-2 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl"}>
                    Category List
                </h1>
            </div>

            <Link to={"/admin/category/create"}
                className="mb-6 text-white bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:ring-blue-300 font-medium rounded-lg text-sm px-5 py-2.5 mr-2 mb-2 dark:bg-blue-600 dark:hover:bg-blue-700 focus:outline-none dark:focus:ring-blue-800"
            >
                Create
            </Link>

            <div className="mt-6 relative overflow-x-auto">

                <table className="w-full text-sm text-left text-gray-500 dark:text-gray-400">
                    <thead className="text-xs text-gray-700 uppercase bg-gray-50 dark:bg-gray-700 dark:text-gray-400">
                    <tr>
                        <th scope="col" className="px-6 py-3">
                            Name
                        </th>
                        <th scope="col" className="px-6 py-3">
                            Description
                        </th>
                        <th scope="col" className="px-6 py-3">

                        </th>
                    </tr>
                    </thead>
                    <tbody>
                        {content}
                    </tbody>
                </table>
            </div>

        </>
    )
}

export default CategoryListPage;
