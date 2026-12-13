import { success, ApiError } from '../../utils/http.js';
import { intParam, isId } from '../../utils/validate.js';
import * as productService from './product.service.js';

const SORT_KEYS = ['new', 'sales', 'priceAsc', 'priceDesc'];

export function list(req, res) {
  const { keyword, sort, categoryId } = req.query;
  success(
    res,
    productService.listProducts({
      keyword: typeof keyword === 'string' ? keyword.trim().slice(0, 30) : '',
      // 非法的分类 id 视为不筛选
      categoryId: isId(Number(categoryId)) ? Number(categoryId) : null,
      sort: SORT_KEYS.includes(sort) ? sort : 'new',
      page: intParam(req.query.page, 1),
      pageSize: intParam(req.query.pageSize, 12, 1, 50),
    }),
  );
}

export function detail(req, res) {
  const product = productService.getProduct(Number(req.params.id));
  if (!product) throw new ApiError(404, '商品不存在');
  success(res, product);
}

export function categories(_req, res) {
  success(res, productService.listCategories());
}
