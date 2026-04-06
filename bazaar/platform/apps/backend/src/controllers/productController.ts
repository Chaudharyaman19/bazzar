import { Request, Response } from "express";
import { Product, Store, Category } from "../models/index";
import { AuthRequest } from "../middleware/auth";
import {
  sendSuccess,
  sendError,
  generateSlug,
  getPagination,
  paginationMeta,
} from "../utils/helpers";

export const getProducts = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { search, category, minPrice, maxPrice, sort, store } = req.query;
    const { page, limit, skip } = getPagination(req.query);
    const query: any = { status: "ACTIVE" };
    if (search) query.$text = { $search: search as string };
    if (category) query.category = category;
    if (store) query.store = store;
    if (minPrice || maxPrice) {
      query.price = {
        ...(minPrice && { $gte: Number(minPrice) }),
        ...(maxPrice && { $lte: Number(maxPrice) }),
      };
    }
    let sortObj: any = { createdAt: -1 };
    if (sort === "price_asc") sortObj = { price: 1 };
    else if (sort === "price_desc") sortObj = { price: -1 };
    else if (sort === "rating") sortObj = { rating: -1 };
    else if (sort === "popular") sortObj = { soldCount: -1 };
    else if (sort === "discount") sortObj = { comparePrice: -1 };

    const [products, total] = await Promise.all([
      Product.find(query)
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .populate("category", "name slug")
        .populate("store", "name slug logo rating"),
      Product.countDocuments(query),
    ]);
    sendSuccess(
      res,
      { products, total },
      "OK",
      200,
      paginationMeta(total, page, limit),
    );
  } catch (error: any) {
    sendError(res, error.message, 500);
  }
};

export const getFeaturedProducts = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  try {
    const products = await Product.find({ isFeatured: true, status: "ACTIVE" })
      .sort({ soldCount: -1 })
      .limit(20)
      .populate("category", "name slug")
      .populate("store", "name slug logo");
    sendSuccess(res, { products });
  } catch (error: any) {
    sendError(res, error.message, 500);
  }
};

export const getProductBySlug = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const product = await Product.findOne({ slug: req.params.slug })
      .populate("category", "name slug")
      .populate("store", "name slug logo rating status");
    if (!product) {
      sendError(res, "Product not found", 404);
      return;
    }
    await Product.findByIdAndUpdate(product._id, { $inc: { viewCount: 1 } });
    sendSuccess(res, product);
  } catch (error: any) {
    sendError(res, error.message, 500);
  }
};

export const getSellerProducts = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const store = await Store.findOne({ owner: req.user._id });
    if (!store) {
      sendError(res, "Store not found", 404);
      return;
    }
    const { page, limit, skip } = getPagination(req.query);
    const { search, status } = req.query;
    const query: any = { store: store._id };
    if (search) query.name = { $regex: search, $options: "i" };
    if (status) query.status = status;
    const [products, total] = await Promise.all([
      Product.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("category", "name"),
      Product.countDocuments(query),
    ]);
    sendSuccess(
      res,
      { products, total },
      "OK",
      200,
      paginationMeta(total, page, limit),
    );
  } catch (error: any) {
    sendError(res, error.message, 500);
  }
};

export const createProduct = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const store = await Store.findOne({ owner: req.user._id });
    if (!store) {
      sendError(res, "Store not found. Create a store first.", 404);
      return;
    }
    if (store.status !== "APPROVED") {
      sendError(res, "Your store is pending approval", 403);
      return;
    }
    if (req.body.category) {
      const cat = await Category.findById(req.body.category);
      if (!cat) {
        sendError(res, "Invalid category", 400);
        return;
      }
    }
    const slug = generateSlug(req.body.name);
    const product = await Product.create({
      ...req.body,
      slug,
      store: store._id,
    });
    sendSuccess(res, product, "Product created", 201);
  } catch (error: any) {
    sendError(res, error.message || "Failed to create product", 500);
  }
};

export const updateProduct = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const store = await Store.findOne({ owner: req.user._id });
    if (!store) {
      sendError(res, "Store not found", 404);
      return;
    }
    const product = await Product.findOne({
      _id: req.params.id,
      store: store._id,
    });
    if (!product) {
      sendError(res, "Product not found", 404);
      return;
    }
    const updated = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    sendSuccess(res, updated, "Product updated");
  } catch (error: any) {
    sendError(res, error.message, 500);
  }
};

export const deleteProduct = async (
  req: AuthRequest,
  res: Response,
): Promise<void> => {
  try {
    const store = await Store.findOne({ owner: req.user._id });
    if (!store) {
      sendError(res, "Store not found", 404);
      return;
    }
    const product = await Product.findOneAndDelete({
      _id: req.params.id,
      store: store._id,
    });
    if (!product) {
      sendError(res, "Product not found", 404);
      return;
    }
    sendSuccess(res, null, "Product deleted");
  } catch (error: any) {
    sendError(res, error.message, 500);
  }
};
